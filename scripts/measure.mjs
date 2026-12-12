// 専用測定スクリプト: 全機体プリセット × 全ステージの物理シミュレーション結果を数値のみで出力する。
// 評価・良し悪しの判定は一切記載しない。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { performance } from 'node:perf_hooks';
import { createServer } from 'vite';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const args = process.argv.slice(2);
let jsonOutPath = null;
for (let i = 0; i < args.length; i += 1) {
  if (args[i] === '--json-out' && args[i + 1]) {
    jsonOutPath = path.resolve(rootDir, args[i + 1]);
    i += 1;
  }
}

const CONDITION = {
  charge: 0.6,
  elevationRad: 0.15,
  yawRad: 0,
  stepDt: 1 / 30,
  maxSimTimeSec: 150,
};

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function qRotate(q, v) {
  const [w, x, y, z] = q;
  const tx = 2 * (y * v[2] - z * v[1]);
  const ty = 2 * (z * v[0] - x * v[2]);
  const tz = 2 * (x * v[1] - y * v[0]);
  return [
    v[0] + w * tx + (y * tz - z * ty),
    v[1] + w * ty + (z * tx - x * tz),
    v[2] + w * tz + (x * ty - y * tx),
  ];
}

function attitudeDeg(quat) {
  const fwd = qRotate(quat, [1, 0, 0]);
  const up = qRotate(quat, [0, 1, 0]);
  const right = qRotate(quat, [0, 0, 1]);
  const pitchDeg = (Math.asin(clamp(fwd[1], -1, 1)) * 180) / Math.PI;
  const rollDeg = (Math.atan2(-right[1], up[1]) * 180) / Math.PI;
  return { pitchDeg, rollDeg };
}

function stdDev(values) {
  if (values.length === 0) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((acc, v) => acc + (v - mean) * (v - mean), 0) / values.length;
  return Math.sqrt(variance);
}

function sampleAtFraction(samples, frac) {
  if (samples.length === 0) return 0;
  const idx = Math.min(samples.length - 1, Math.max(0, Math.round((samples.length - 1) * frac)));
  return samples[idx];
}

const vite = await createServer({
  root: rootDir,
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'silent',
});

try {
  const { FlightSession } = await vite.ssrLoadModule('/src/sim/FlightSession.ts');
  const { PRESET_IDS, PRESETS, staticMarginOf } = await vite.ssrLoadModule('/src/sim/GliderModel.ts');
  const { STAGES } = await vite.ssrLoadModule('/src/sim/Stage.ts');

  const presetSpecs = [];
  for (const id of PRESET_IDS) {
    const m = PRESETS[id];
    const sm = staticMarginOf(m);
    const trimDeg = (m.elevatorTrim * 180) / Math.PI;
    presetSpecs.push({
      preset: id,
      mass_g: Number((m.mass * 1000).toFixed(3)),
      span_mm: Number((m.span * 1000).toFixed(1)),
      length_mm: Number((m.length * 1000).toFixed(1)),
      aspect_ratio: Number(m.aspectRatio.toFixed(3)),
      lift_slope: Number(m.liftSlope.toFixed(3)),
      static_margin: Number(sm.toFixed(4)),
      elevator_trim_deg: Number(trimDeg.toFixed(2)),
    });
  }

  const runs = [];
  for (const stage of STAGES) {
    for (const presetId of PRESET_IDS) {
      const t0 = performance.now();
      const session = new FlightSession(stage);
      session.selectPreset(presetId);
      session.setAim(CONDITION.charge, CONDITION.elevationRad, CONDITION.yawRad);
      const startZ = session.body.pos[2];
      const released = session.release();
      if (!released) {
        throw new Error(`release() returned false for stage=${stage.id}, preset=${presetId}`);
      }

      const speeds = [];
      const pitches = [];
      const rolls = [];
      let maxAbsRollDeg = 0;
      let maxLatM = 0;

      for (let t = 0; t < CONDITION.maxSimTimeSec && !session.result; t += CONDITION.stepDt) {
        session.update(CONDITION.stepDt);
        if (session.phase === 'flight') {
          const v = Math.hypot(session.body.vel[0], session.body.vel[1], session.body.vel[2]);
          const { pitchDeg, rollDeg } = attitudeDeg(session.body.quat);
          speeds.push(v);
          pitches.push(pitchDeg);
          rolls.push(rollDeg);
          const absRoll = Math.abs(rollDeg);
          if (absRoll > maxAbsRollDeg) maxAbsRollDeg = absRoll;
          const lat = Math.abs(session.body.pos[2] - startZ);
          if (lat > maxLatM) maxLatM = lat;
        }
      }
      const wallMs = performance.now() - t0;
      const res = session.result;
      const lastPos = res && res.frames.length > 0 ? res.frames[res.frames.length - 1].pos : session.body.pos;

      // 投擲パルス(0.06s)完了直後を初速として取得（約3ステップ目、無ければ先頭）
      const vStart = speeds.length > 2 ? Math.max(speeds[0], speeds[1], speeds[2]) : (speeds[0] ?? 0);
      const vMax = speeds.length > 0 ? Math.max(...speeds) : 0;
      const vMin = speeds.length > 0 ? Math.min(...speeds) : 0;
      const vAvg = speeds.length > 0 ? speeds.reduce((a, b) => a + b, 0) / speeds.length : 0;
      const vQ25 = sampleAtFraction(speeds, 0.25);
      const vQ50 = sampleAtFraction(speeds, 0.5);
      const vQ75 = sampleAtFraction(speeds, 0.75);
      const vEnd = speeds.length > 0 ? speeds[speeds.length - 1] : 0;

      runs.push({
        stage: stage.id,
        preset: presetId,
        distance_m: res ? Number(res.distance.toFixed(2)) : null,
        max_alt_m: Number((res ? res.maxAltitude : session.maxAltitude).toFixed(2)),
        flight_time_s: Number(session.flightTime.toFixed(2)),
        thermal_combo: res ? res.thermalCombo : session.thermalCombo,
        score: res ? res.score : null,
        end_reason: res ? res.endReason : 'no_result',
        end_x_m: Number(lastPos[0].toFixed(2)),
        end_y_m: Number(lastPos[1].toFixed(2)),
        end_z_m: Number(lastPos[2].toFixed(2)),
        sim_wall_ms: Number(wallMs.toFixed(1)),
        pitch_std_deg: Number(stdDev(pitches).toFixed(2)),
        roll_std_deg: Number(stdDev(rolls).toFixed(2)),
        max_abs_roll_deg: Number(maxAbsRollDeg.toFixed(2)),
        max_lat_m: Number(maxLatM.toFixed(2)),
        v_start_ms: Number(vStart.toFixed(2)),
        v_q25_ms: Number(vQ25.toFixed(2)),
        v_q50_ms: Number(vQ50.toFixed(2)),
        v_q75_ms: Number(vQ75.toFixed(2)),
        v_end_ms: Number(vEnd.toFixed(2)),
        v_min_ms: Number(vMin.toFixed(2)),
        v_max_ms: Number(vMax.toFixed(2)),
        v_avg_ms: Number(vAvg.toFixed(2)),
      });
    }
  }

  if (jsonOutPath) {
    fs.mkdirSync(path.dirname(jsonOutPath), { recursive: true });
    fs.writeFileSync(
      jsonOutPath,
      JSON.stringify({ condition: CONDITION, presets: presetSpecs, runs }, null, 2),
      'utf8',
    );
  }

  const lines = [];
  lines.push('### 測定条件');
  lines.push(`- charge: ${CONDITION.charge}`);
  lines.push(`- elevation_rad: ${CONDITION.elevationRad}`);
  lines.push(`- yaw_rad: ${CONDITION.yawRad}`);
  lines.push(`- step_dt_sec: ${CONDITION.stepDt.toFixed(6)}`);
  lines.push(`- max_sim_time_sec: ${CONDITION.maxSimTimeSec}`);
  lines.push('');

  lines.push('### 機体プリセット諸元');
  lines.push('| preset | mass_g | span_mm | length_mm | aspect_ratio | lift_slope | static_margin | elevator_trim_deg |');
  lines.push('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
  for (const p of presetSpecs) {
    lines.push(
      `| ${p.preset} | ${p.mass_g.toFixed(3)} | ${p.span_mm.toFixed(1)} | ${p.length_mm.toFixed(1)} | ${p.aspect_ratio.toFixed(3)} | ${p.lift_slope.toFixed(3)} | ${p.static_margin.toFixed(4)} | ${p.elevator_trim_deg.toFixed(2)} |`,
    );
  }
  lines.push('');

  lines.push('### ステージ × 機体 飛行測定結果（基本）');
  lines.push('| stage | preset | distance_m | max_alt_m | flight_time_s | thermal_combo | score | end_reason | end_x_m | end_y_m | end_z_m | sim_wall_ms |');
  lines.push('| --- | --- | ---: | ---: | ---: | ---: | ---: | --- | ---: | ---: | ---: | ---: |');
  for (const r of runs) {
    lines.push(
      `| ${r.stage} | ${r.preset} | ${r.distance_m === null ? 'null' : r.distance_m.toFixed(2)} | ${r.max_alt_m.toFixed(2)} | ${r.flight_time_s.toFixed(2)} | ${r.thermal_combo} | ${r.score === null ? 'null' : r.score} | ${r.end_reason} | ${r.end_x_m.toFixed(2)} | ${r.end_y_m.toFixed(2)} | ${r.end_z_m.toFixed(2)} | ${r.sim_wall_ms.toFixed(1)} |`,
    );
  }
  lines.push('');

  lines.push('### ステージ × 機体 安定性・速度変化');
  lines.push('| stage | preset | pitch_std_deg | roll_std_deg | max_abs_roll_deg | max_lat_m | v_start_ms | v_q25_ms | v_q50_ms | v_q75_ms | v_end_ms | v_min_ms | v_max_ms | v_avg_ms |');
  lines.push('| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
  for (const r of runs) {
    lines.push(
      `| ${r.stage} | ${r.preset} | ${r.pitch_std_deg.toFixed(2)} | ${r.roll_std_deg.toFixed(2)} | ${r.max_abs_roll_deg.toFixed(2)} | ${r.max_lat_m.toFixed(2)} | ${r.v_start_ms.toFixed(2)} | ${r.v_q25_ms.toFixed(2)} | ${r.v_q50_ms.toFixed(2)} | ${r.v_q75_ms.toFixed(2)} | ${r.v_end_ms.toFixed(2)} | ${r.v_min_ms.toFixed(2)} | ${r.v_max_ms.toFixed(2)} | ${r.v_avg_ms.toFixed(2)} |`,
    );
  }

  console.log(lines.join('\n'));
} finally {
  await vite.close();
}
