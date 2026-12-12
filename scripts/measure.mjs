// 専用測定スクリプト: 全機体プリセット × 全ステージの物理シミュレーション結果を数値のみで出力する。
// 評価・良し悪しの判定は一切記載しない。
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { performance } from 'node:perf_hooks';
import { createServer } from 'vite';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const CONDITION = {
  charge: 0.6,
  elevationRad: 0.15,
  yawRad: 0,
  stepDt: 1 / 30,
  maxSimTimeSec: 150,
};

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
  for (const id of PRESET_IDS) {
    const m = PRESETS[id];
    const sm = staticMarginOf(m);
    const trimDeg = (m.elevatorTrim * 180) / Math.PI;
    lines.push(
      `| ${id} | ${(m.mass * 1000).toFixed(3)} | ${(m.span * 1000).toFixed(1)} | ${(m.length * 1000).toFixed(1)} | ${m.aspectRatio.toFixed(3)} | ${m.liftSlope.toFixed(3)} | ${sm.toFixed(4)} | ${trimDeg.toFixed(2)} |`,
    );
  }
  lines.push('');

  lines.push('### ステージ × 機体 飛行測定結果');
  lines.push('| stage | preset | distance_m | max_alt_m | flight_time_s | thermal_combo | score | end_reason | end_x_m | end_y_m | end_z_m | sim_wall_ms |');
  lines.push('| --- | --- | ---: | ---: | ---: | ---: | ---: | --- | ---: | ---: | ---: | ---: |');

  for (const stage of STAGES) {
    for (const presetId of PRESET_IDS) {
      const t0 = performance.now();
      const session = new FlightSession(stage);
      session.selectPreset(presetId);
      session.setAim(CONDITION.charge, CONDITION.elevationRad, CONDITION.yawRad);
      const released = session.release();
      if (!released) {
        throw new Error(`release() returned false for stage=${stage.id}, preset=${presetId}`);
      }
      for (let t = 0; t < CONDITION.maxSimTimeSec && !session.result; t += CONDITION.stepDt) {
        session.update(CONDITION.stepDt);
      }
      const wallMs = performance.now() - t0;
      const res = session.result;
      if (!res) {
        lines.push(
          `| ${stage.id} | ${presetId} | null | ${session.maxAltitude.toFixed(2)} | ${session.flightTime.toFixed(2)} | ${session.thermalCombo} | null | no_result | ${session.body.pos[0].toFixed(2)} | ${session.body.pos[1].toFixed(2)} | ${session.body.pos[2].toFixed(2)} | ${wallMs.toFixed(1)} |`,
        );
      } else {
        const lastPos = res.frames.length > 0 ? res.frames[res.frames.length - 1].pos : session.body.pos;
        lines.push(
          `| ${stage.id} | ${presetId} | ${res.distance.toFixed(2)} | ${res.maxAltitude.toFixed(2)} | ${session.flightTime.toFixed(2)} | ${res.thermalCombo} | ${res.score} | ${res.endReason} | ${lastPos[0].toFixed(2)} | ${lastPos[1].toFixed(2)} | ${lastPos[2].toFixed(2)} | ${wallMs.toFixed(1)} |`,
        );
      }
    }
  }

  console.log(lines.join('\n'));
} finally {
  await vite.close();
}
