// 専用測定スクリプト:
// 全機体プリセット × 全ステージの標準条件測定（前回差分互換）および
// 投擲条件（charge × elevation）スイープ測定を数値のみで出力する。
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

// ゲーム内入力範囲:
// - charge: 0〜1（POWER_SPEED により powerLevel 1〜5 の離散5段階 = 0.2, 0.4, 0.6, 0.8, 1.0）
// - elevation: 0〜π/2 rad (0°〜90°)。標準条件 0.15 rad (約8.6°) を含む5段階。
const SWEEP_CHARGES = [0.2, 0.4, 0.6, 0.8, 1.0];
const SWEEP_ELEVATIONS = [
  { label: '0.0deg', rad: 0 },
  { label: '8.6deg', rad: 0.15 },
  { label: '20.0deg', rad: (20 * Math.PI) / 180 },
  { label: '35.0deg', rad: (35 * Math.PI) / 180 },
  { label: '55.0deg', rad: (55 * Math.PI) / 180 },
];
// 投げる強さごとの距離・たわみ変化を見るための速度スイープ（ゲーム内 3.5〜9.5 m/s ＋ 高パワー帯 11.5〜16.0 m/s）
const POWER_SWEEP_SPEEDS = [3.5, 5.0, 6.5, 8.0, 9.5, 11.5, 13.5, 16.0];
const AIR_TICK = 0.1;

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

function rankByMetric(entries, key) {
  const valid = entries.filter((e) => typeof e[key] === 'number' && Number.isFinite(e[key]));
  valid.sort((a, b) => b[key] - a[key]);
  if (valid.length === 0) {
    return { firstPresets: [], firstVal: null, secondPresets: [], secondVal: null };
  }
  const firstVal = valid[0][key];
  const firstPresets = valid.filter((e) => e[key] === firstVal).map((e) => e.preset);
  const rest = valid.filter((e) => e[key] < firstVal);
  if (rest.length === 0) {
    return { firstPresets, firstVal, secondPresets: [], secondVal: null };
  }
  const secondVal = rest[0][key];
  const secondPresets = rest.filter((e) => e[key] === secondVal).map((e) => e.preset);
  return { firstPresets, firstVal, secondPresets, secondVal };
}

const vite = await createServer({
  root: rootDir,
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'silent',
});

try {
  const { AirField } = await vite.ssrLoadModule('/src/sim/AirField.ts');
  const { FlightSession, POWER_SPEED } = await vite.ssrLoadModule('/src/sim/FlightSession.ts');
  const { PRESET_IDS, PRESETS, staticMarginOf } = await vite.ssrLoadModule('/src/sim/GliderModel.ts');
  const {
    ALL_FOLD_RECIPES,
    FOLD_COUNTS,
    NOSE_FOLDS,
    PRESET_RECIPES,
    TIP_FOLDS,
    WING_FOLDS,
    presetIdForRecipe,
    recipeKey,
  } = await vite.ssrLoadModule('/src/sim/OrigamiFold.ts');
  const { STAGES } = await vite.ssrLoadModule('/src/sim/Stage.ts');

  const presetSpecs = [];
  for (const id of PRESET_IDS) {
    const m = PRESETS[id];
    const sm = staticMarginOf(m);
    const trimDeg = (m.elevatorTrim * 180) / Math.PI;
    const r = m.rigidity;
    presetSpecs.push({
      preset: id,
      mass_g: Number((m.mass * 1000).toFixed(3)),
      span_mm: Number((m.span * 1000).toFixed(1)),
      length_mm: Number((m.length * 1000).toFixed(1)),
      aspect_ratio: Number(m.aspectRatio.toFixed(3)),
      effective_ar: Number(m.effectiveAspectRatio.toFixed(3)),
      sweep_deg: Number(((m.sweepRad * 180) / Math.PI).toFixed(1)),
      stall_start_deg: Number(((m.stallStart * 180) / Math.PI).toFixed(1)),
      lift_slope: Number(m.liftSlope.toFixed(3)),
      static_margin: Number(sm.toFixed(4)),
      elevator_trim_deg: Number(trimDeg.toFixed(2)),
      bending_stiffness_Nm_rad: Number(r.bendingStiffness.toFixed(4)),
      torsional_stiffness_Nm_rad: Number(r.torsionalStiffness.toFixed(4)),
      yield_angle_deg: Number(((r.yieldAngleRad * 180) / Math.PI).toFixed(2)),
      natural_freq_rad_s: Number(r.naturalFreq.toFixed(1)),
      root_chord_mm: Number((r.rootChord * 1000).toFixed(1)),
      mean_wing_ply: Number(r.meanWingPly.toFixed(2)),
      root_wing_ply: Number(r.rootWingPly.toFixed(2)),
      keel_depth_mm: Number((r.keelDepth * 1000).toFixed(1)),
      winglet_height_mm: Number((r.wingletHeight * 1000).toFixed(1)),
    });
  }

  const runs = [];
  const sweepRuns = [];
  const foldSweepRuns = [];
  const powerSweepRuns = [];
  const nonPresetRecipes = ALL_FOLD_RECIPES.filter((r) => presetIdForRecipe(r) === null);

  for (const stage of STAGES) {
    const stageT0 = performance.now();
    const air = new AirField(stage);
    air.warmUp(4);
    let warmUpRemaining = 26;
    let airAcc = 0;

    // 同一ステージの全 (charge, elevation, preset) と高パワー帯速度スイープを共有 AirField 上でロックステップ実行
    const items = [];
    for (const charge of SWEEP_CHARGES) {
      for (const elev of SWEEP_ELEVATIONS) {
        const isStandard = charge === CONDITION.charge && elev.rad === CONDITION.elevationRad;
        for (const presetId of PRESET_IDS) {
          const session = new FlightSession(stage, air);
          session.selectPreset(presetId);
          session.setAim(charge, elev.rad, CONDITION.yawRad);
          const startZ = session.body.pos[2];
          const powerLevel = session.powerLevel;
          const speedMs = POWER_SPEED[powerLevel];
          const released = session.release();
          if (!released) {
            throw new Error(`release() returned false for stage=${stage.id}, preset=${presetId}, charge=${charge}`);
          }
          items.push({
            kind: 'grid',
            stage: stage.id,
            presetId,
            recipeKey: recipeKey(PRESET_RECIPES[presetId]),
            charge,
            powerLevel,
            speedMs,
            elevationLabel: elev.label,
            elevationRad: elev.rad,
            isStandard,
            session,
            startZ,
            speeds: isStandard ? [] : null,
            pitches: isStandard ? [] : null,
            rolls: isStandard ? [] : null,
            maxAbsRollDeg: 0,
            maxLatM: 0,
            doneAtMs: 0,
          });
        }
        // 既存7プリセット以外の折り方組み合わせ（74通り）も同一 AirField 上でロックステップ実行
        for (const recipe of nonPresetRecipes) {
          const rKey = recipeKey(recipe);
          const session = new FlightSession(stage, air);
          session.selectFold(recipe);
          session.setAim(charge, elev.rad, CONDITION.yawRad);
          const startZ = session.body.pos[2];
          const powerLevel = session.powerLevel;
          const speedMs = POWER_SPEED[powerLevel];
          const released = session.release();
          if (!released) {
            throw new Error(`release() returned false for stage=${stage.id}, recipe=${rKey}, charge=${charge}`);
          }
          items.push({
            kind: 'fold_grid',
            stage: stage.id,
            presetId: null,
            recipeKey: rKey,
            recipe,
            charge,
            powerLevel,
            speedMs,
            elevationLabel: elev.label,
            elevationRad: elev.rad,
            isStandard: false,
            session,
            startZ,
            speeds: null,
            pitches: null,
            rolls: null,
            maxAbsRollDeg: 0,
            maxLatM: 0,
            doneAtMs: 0,
          });
        }
      }
    }

    // 高パワー帯（ゲーム内 9.5 m/s 超）を標準仰角 8.6deg (0.15 rad) で追加測定
    const extraSpeeds = POWER_SWEEP_SPEEDS.filter((sp) => !POWER_SPEED.includes(sp));
    for (const speedMs of extraSpeeds) {
      for (const presetId of PRESET_IDS) {
        const session = new FlightSession(stage, air);
        session.selectPreset(presetId);
        session.setAim(1.0, CONDITION.elevationRad, CONDITION.yawRad);
        const startZ = session.body.pos[2];
        const released = session.release(speedMs);
        if (!released) {
          throw new Error(`release(${speedMs}) returned false for stage=${stage.id}, preset=${presetId}`);
        }
        items.push({
          kind: 'extra_power',
          stage: stage.id,
          presetId,
          charge: null,
          powerLevel: null,
          speedMs,
          elevationLabel: '8.6deg',
          elevationRad: CONDITION.elevationRad,
          isStandard: false,
          session,
          startZ,
          speeds: null,
          pitches: null,
          rolls: null,
          maxAbsRollDeg: 0,
          maxLatM: 0,
          doneAtMs: 0,
        });
      }
    }

    const dt = Math.min(CONDITION.stepDt, 0.05);
    for (let t = 0; t < CONDITION.maxSimTimeSec; t += CONDITION.stepDt) {
      let activeCount = 0;
      for (const it of items) {
        if (!it.session.result) activeCount += 1;
      }
      if (activeCount === 0) break;

      if (warmUpRemaining > 0) {
        const chunk = Math.min(warmUpRemaining, 0.3);
        air.step(chunk);
        warmUpRemaining -= chunk;
      }
      airAcc += dt;
      while (airAcc >= AIR_TICK) {
        airAcc -= AIR_TICK;
        air.step(AIR_TICK);
      }

      for (const it of items) {
        const s = it.session;
        if (s.result) continue;
        s.update(CONDITION.stepDt);
        if (it.isStandard && s.phase === 'flight') {
          const v = Math.hypot(s.body.vel[0], s.body.vel[1], s.body.vel[2]);
          const { pitchDeg, rollDeg } = attitudeDeg(s.body.quat);
          it.speeds.push(v);
          it.pitches.push(pitchDeg);
          it.rolls.push(rollDeg);
          const absRoll = Math.abs(rollDeg);
          if (absRoll > it.maxAbsRollDeg) it.maxAbsRollDeg = absRoll;
          const lat = Math.abs(s.body.pos[2] - it.startZ);
          if (lat > it.maxLatM) it.maxLatM = lat;
        }
        if (s.result) {
          it.doneAtMs = performance.now() - stageT0;
        }
      }
    }

    const stageWallMs = performance.now() - stageT0;

    for (const it of items) {
      const s = it.session;
      const res = s.result;
      const lastPos = res && res.frames.length > 0 ? res.frames[res.frames.length - 1].pos : s.body.pos;
      const wallMs = it.doneAtMs || stageWallMs;

      const maxFlexDeg = Number(((s.body.maxWingFlexRad * 180) / Math.PI).toFixed(2));
      const plasticFlexDeg = Number(((s.body.wingPlasticFlex * 180) / Math.PI).toFixed(2));
      const maxTwistDeg = Number(((s.body.maxWingTwistRad * 180) / Math.PI).toFixed(2));
      const peakMomentMNm = Number((s.body.peakBendMomentNm * 1000).toFixed(3));

      if (it.kind === 'grid') {
        const sweepEntry = {
          stage: it.stage,
          charge: it.charge,
          power_level: it.powerLevel,
          speed_ms: it.speedMs,
          elevation_label: it.elevationLabel,
          elevation_rad: Number(it.elevationRad.toFixed(4)),
          preset: it.presetId,
          distance_m: res ? Number(res.distance.toFixed(2)) : null,
          max_alt_m: Number((res ? res.maxAltitude : s.maxAltitude).toFixed(2)),
          flight_time_s: Number(s.flightTime.toFixed(2)),
          thermal_combo: res ? res.thermalCombo : s.thermalCombo,
          score: res ? res.score : null,
          end_reason: res ? res.endReason : 'no_result',
          max_flex_deg: maxFlexDeg,
          plastic_flex_deg: plasticFlexDeg,
          max_twist_deg: maxTwistDeg,
          peak_moment_mNm: peakMomentMNm,
        };
        sweepRuns.push(sweepEntry);
        foldSweepRuns.push({
          stage: it.stage,
          charge: it.charge,
          elevation_label: it.elevationLabel,
          preset: it.recipeKey,
          matched_preset: it.presetId,
          distance_m: sweepEntry.distance_m,
          flight_time_s: sweepEntry.flight_time_s,
          score: sweepEntry.score,
          max_flex_deg: maxFlexDeg,
          plastic_flex_deg: plasticFlexDeg,
          end_reason: sweepEntry.end_reason,
        });

        if (it.elevationRad === CONDITION.elevationRad) {
          powerSweepRuns.push({
            stage: it.stage,
            speed_ms: it.speedMs,
            band: 'in_game',
            preset: it.presetId,
            distance_m: sweepEntry.distance_m,
            flight_time_s: sweepEntry.flight_time_s,
            score: sweepEntry.score,
            max_flex_deg: maxFlexDeg,
            plastic_flex_deg: plasticFlexDeg,
            max_twist_deg: maxTwistDeg,
            peak_moment_mNm: peakMomentMNm,
            end_reason: sweepEntry.end_reason,
          });
        }

        if (it.isStandard) {
          const speeds = it.speeds;
          const vStart = speeds.length > 2 ? Math.max(speeds[0], speeds[1], speeds[2]) : (speeds[0] ?? 0);
          const vMax = speeds.length > 0 ? Math.max(...speeds) : 0;
          const vMin = speeds.length > 0 ? Math.min(...speeds) : 0;
          const vAvg = speeds.length > 0 ? speeds.reduce((a, b) => a + b, 0) / speeds.length : 0;
          const vQ25 = sampleAtFraction(speeds, 0.25);
          const vQ50 = sampleAtFraction(speeds, 0.5);
          const vQ75 = sampleAtFraction(speeds, 0.75);
          const vEnd = speeds.length > 0 ? speeds[speeds.length - 1] : 0;

          runs.push({
            stage: it.stage,
            preset: it.presetId,
            distance_m: sweepEntry.distance_m,
            max_alt_m: sweepEntry.max_alt_m,
            flight_time_s: sweepEntry.flight_time_s,
            thermal_combo: sweepEntry.thermal_combo,
            score: sweepEntry.score,
            end_reason: sweepEntry.end_reason,
            end_x_m: Number(lastPos[0].toFixed(2)),
            end_y_m: Number(lastPos[1].toFixed(2)),
            end_z_m: Number(lastPos[2].toFixed(2)),
            sim_wall_ms: Number(wallMs.toFixed(1)),
            pitch_std_deg: Number(stdDev(it.pitches).toFixed(2)),
            roll_std_deg: Number(stdDev(it.rolls).toFixed(2)),
            max_abs_roll_deg: Number(it.maxAbsRollDeg.toFixed(2)),
            max_lat_m: Number(it.maxLatM.toFixed(2)),
            v_start_ms: Number(vStart.toFixed(2)),
            v_q25_ms: Number(vQ25.toFixed(2)),
            v_q50_ms: Number(vQ50.toFixed(2)),
            v_q75_ms: Number(vQ75.toFixed(2)),
            v_end_ms: Number(vEnd.toFixed(2)),
            v_min_ms: Number(vMin.toFixed(2)),
            v_max_ms: Number(vMax.toFixed(2)),
            v_avg_ms: Number(vAvg.toFixed(2)),
            max_flex_deg: maxFlexDeg,
            plastic_flex_deg: plasticFlexDeg,
            max_twist_deg: maxTwistDeg,
            peak_moment_mNm: peakMomentMNm,
          });
        }
      } else if (it.kind === 'fold_grid') {
        foldSweepRuns.push({
          stage: it.stage,
          charge: it.charge,
          elevation_label: it.elevationLabel,
          preset: it.recipeKey,
          matched_preset: null,
          distance_m: res ? Number(res.distance.toFixed(2)) : null,
          flight_time_s: Number(s.flightTime.toFixed(2)),
          score: res ? res.score : null,
          max_flex_deg: maxFlexDeg,
          plastic_flex_deg: plasticFlexDeg,
          end_reason: res ? res.endReason : 'no_result',
        });
      } else {
        powerSweepRuns.push({
          stage: it.stage,
          speed_ms: it.speedMs,
          band: 'high_power',
          preset: it.presetId,
          distance_m: res ? Number(res.distance.toFixed(2)) : null,
          flight_time_s: Number(s.flightTime.toFixed(2)),
          score: res ? res.score : null,
          max_flex_deg: maxFlexDeg,
          plastic_flex_deg: plasticFlexDeg,
          max_twist_deg: maxTwistDeg,
          peak_moment_mNm: peakMomentMNm,
          end_reason: res ? res.endReason : 'no_result',
        });
      }
    }
  }

  // 条件 × ステージごとの1位表と機体別1位回数（距離・スコア・滞空時間）
  const stageIds = STAGES.map((s) => s.id);
  const firstCounts = Object.fromEntries(
    PRESET_IDS.map((id) => [
      id,
      {
        preset: id,
        distance_1st_total: 0,
        distance_1st_by_stage: Object.fromEntries(stageIds.map((st) => [st, 0])),
        score_1st_total: 0,
        score_1st_by_stage: Object.fromEntries(stageIds.map((st) => [st, 0])),
        flight_time_1st_total: 0,
        flight_time_1st_by_stage: Object.fromEntries(stageIds.map((st) => [st, 0])),
      },
    ]),
  );

  const sweepRankings = [];
  for (const stage of STAGES) {
    for (const charge of SWEEP_CHARGES) {
      for (const elev of SWEEP_ELEVATIONS) {
        const group = sweepRuns.filter(
          (r) => r.stage === stage.id && r.charge === charge && r.elevation_label === elev.label,
        );
        const distRank = rankByMetric(group, 'distance_m');
        const scoreRank = rankByMetric(group, 'score');
        const timeRank = rankByMetric(group, 'flight_time_s');
        for (const p of distRank.firstPresets) {
          firstCounts[p].distance_1st_total += 1;
          firstCounts[p].distance_1st_by_stage[stage.id] += 1;
        }
        for (const p of scoreRank.firstPresets) {
          firstCounts[p].score_1st_total += 1;
          firstCounts[p].score_1st_by_stage[stage.id] += 1;
        }
        for (const p of timeRank.firstPresets) {
          firstCounts[p].flight_time_1st_total += 1;
          firstCounts[p].flight_time_1st_by_stage[stage.id] += 1;
        }
        sweepRankings.push({
          stage: stage.id,
          charge,
          elevation_label: elev.label,
          elevation_rad: Number(elev.rad.toFixed(4)),
          distance_1st_preset: distRank.firstPresets.join('/'),
          distance_1st_m: distRank.firstVal,
          distance_2nd_preset: distRank.secondPresets.join('/'),
          distance_2nd_m: distRank.secondVal,
          score_1st_preset: scoreRank.firstPresets.join('/'),
          score_1st_val: scoreRank.firstVal,
          score_2nd_preset: scoreRank.secondPresets.join('/'),
          score_2nd_val: scoreRank.secondVal,
          flight_time_1st_preset: timeRank.firstPresets.join('/'),
          flight_time_1st_s: timeRank.firstVal,
          flight_time_2nd_preset: timeRank.secondPresets.join('/'),
          flight_time_2nd_s: timeRank.secondVal,
        });
      }
    }
  }

  // 拡張条件スイープ（既にある軸：風条件・投擲向き yaw・空間制約/障害物）
  const baseSchool = STAGES.find((s) => s.id === 'schoolyard') ?? STAGES[0];
  const baseYard = STAGES.find((s) => s.id === 'yard') ?? STAGES[1];
  const ENV_SCENARIOS = [
    {
      id: 'wind_calm',
      axis: 'wind',
      stageSpec: { ...baseSchool, wind: [0, 0, 0], heatScale: 0 },
      cases: [
        { charge: 0.2, elev: SWEEP_ELEVATIONS[1], yaw: 0 },
        { charge: 0.4, elev: SWEEP_ELEVATIONS[1], yaw: 0 },
        { charge: 0.6, elev: SWEEP_ELEVATIONS[1], yaw: 0 },
        { charge: 0.8, elev: SWEEP_ELEVATIONS[1], yaw: 0 },
        { charge: 1.0, elev: SWEEP_ELEVATIONS[1], yaw: 0 },
      ],
    },
    {
      id: 'wind_head',
      axis: 'wind',
      stageSpec: { ...baseSchool, wind: [-2.6, 0, 0], heatScale: 0 },
      cases: [
        { charge: 0.6, elev: SWEEP_ELEVATIONS[0], yaw: 0 },
        { charge: 0.8, elev: SWEEP_ELEVATIONS[0], yaw: 0 },
        { charge: 1.0, elev: SWEEP_ELEVATIONS[0], yaw: 0 },
        { charge: 0.6, elev: SWEEP_ELEVATIONS[1], yaw: 0 },
        { charge: 0.8, elev: SWEEP_ELEVATIONS[1], yaw: 0 },
        { charge: 1.0, elev: SWEEP_ELEVATIONS[1], yaw: 0 },
      ],
    },
    {
      id: 'wind_tail',
      axis: 'wind',
      stageSpec: { ...baseSchool, wind: [2.2, 0, 0], heatScale: 0 },
      cases: [
        { charge: 0.4, elev: SWEEP_ELEVATIONS[1], yaw: 0 },
        { charge: 0.6, elev: SWEEP_ELEVATIONS[1], yaw: 0 },
        { charge: 0.8, elev: SWEEP_ELEVATIONS[1], yaw: 0 },
        { charge: 0.4, elev: SWEEP_ELEVATIONS[2], yaw: 0 },
        { charge: 0.6, elev: SWEEP_ELEVATIONS[2], yaw: 0 },
        { charge: 0.8, elev: SWEEP_ELEVATIONS[2], yaw: 0 },
      ],
    },
    {
      id: 'wind_cross',
      axis: 'wind',
      stageSpec: { ...baseSchool, wind: [0.2, 0, 2.6], heatScale: 0 },
      cases: [
        { charge: 0.4, elev: SWEEP_ELEVATIONS[1], yaw: 0 },
        { charge: 0.6, elev: SWEEP_ELEVATIONS[1], yaw: 0 },
        { charge: 0.8, elev: SWEEP_ELEVATIONS[1], yaw: 0 },
        { charge: 1.0, elev: SWEEP_ELEVATIONS[1], yaw: 0 },
      ],
    },
    {
      id: 'yard_yaw',
      axis: 'yaw',
      stageSpec: baseYard,
      cases: [
        { charge: 0.6, elev: SWEEP_ELEVATIONS[1], yaw: -0.3 },
        { charge: 0.6, elev: SWEEP_ELEVATIONS[1], yaw: 0.3 },
        { charge: 0.8, elev: SWEEP_ELEVATIONS[1], yaw: -0.3 },
        { charge: 0.8, elev: SWEEP_ELEVATIONS[1], yaw: 0.3 },
        { charge: 0.6, elev: SWEEP_ELEVATIONS[2], yaw: 0.3 },
        { charge: 0.8, elev: SWEEP_ELEVATIONS[2], yaw: 0.3 },
      ],
    },
    {
      id: 'space_corridor',
      axis: 'space',
      stageSpec: {
        ...baseSchool,
        wind: [0.2, 0, 1.8],
        heatScale: 0,
        obstacles: [
          ...baseSchool.obstacles,
          { id: 'corridor_left', kind: 'wall', min: [8, 0, -24], max: [120, 22, -7] },
          { id: 'corridor_right', kind: 'wall', min: [8, 0, 7], max: [120, 22, 24] },
        ],
      },
      cases: [
        { charge: 0.4, elev: SWEEP_ELEVATIONS[1], yaw: 0 },
        { charge: 0.6, elev: SWEEP_ELEVATIONS[1], yaw: 0 },
        { charge: 0.8, elev: SWEEP_ELEVATIONS[1], yaw: 0 },
        { charge: 1.0, elev: SWEEP_ELEVATIONS[1], yaw: 0 },
      ],
    },
    {
      id: 'space_blocker',
      axis: 'space',
      stageSpec: {
        ...baseSchool,
        wind: [0.2, 0, 1.2],
        heatScale: 0,
        obstacles: [
          ...baseSchool.obstacles,
          { id: 'front_wall', kind: 'wall', min: [22, 0, -4], max: [26, 16, 12] },
        ],
      },
      cases: [
        { charge: 0.4, elev: SWEEP_ELEVATIONS[1], yaw: 0 },
        { charge: 0.6, elev: SWEEP_ELEVATIONS[1], yaw: 0 },
        { charge: 0.8, elev: SWEEP_ELEVATIONS[1], yaw: 0 },
        { charge: 0.6, elev: SWEEP_ELEVATIONS[1], yaw: 0.18 },
      ],
    },
  ];

  const envSweepRuns = [];
  for (const sc of ENV_SCENARIOS) {
    const air = new AirField(sc.stageSpec);
    air.warmUp(4);
    let warmUpRemaining = sc.stageSpec.heatScale > 0 ? 26 : 0;
    let airAcc = 0;
    const envItems = [];
    for (const cs of sc.cases) {
      for (const presetId of PRESET_IDS) {
        const session = new FlightSession(sc.stageSpec, air);
        session.selectPreset(presetId);
        session.setAim(cs.charge, cs.elev.rad, cs.yaw);
        const released = session.release();
        if (!released) {
          throw new Error(`release() returned false for env=${sc.id}, preset=${presetId}, charge=${cs.charge}`);
        }
        envItems.push({
          scenario: sc.id,
          axis: sc.axis,
          charge: cs.charge,
          elevationLabel: cs.elev.label,
          yawRad: cs.yaw,
          presetId,
          session,
        });
      }
    }
    const dt = Math.min(CONDITION.stepDt, 0.05);
    for (let t = 0; t < CONDITION.maxSimTimeSec; t += CONDITION.stepDt) {
      let activeCount = 0;
      for (const it of envItems) if (!it.session.result) activeCount += 1;
      if (activeCount === 0) break;
      if (warmUpRemaining > 0) {
        const chunk = Math.min(warmUpRemaining, 0.3);
        air.step(chunk);
        warmUpRemaining -= chunk;
      }
      airAcc += dt;
      while (airAcc >= AIR_TICK) {
        airAcc -= AIR_TICK;
        air.step(AIR_TICK);
      }
      for (const it of envItems) {
        if (!it.session.result) it.session.update(CONDITION.stepDt);
      }
    }
    for (const it of envItems) {
      const s = it.session;
      const res = s.result;
      envSweepRuns.push({
        scenario: it.scenario,
        axis: it.axis,
        charge: it.charge,
        elevation_label: it.elevationLabel,
        yaw_rad: Number(it.yawRad.toFixed(2)),
        preset: it.presetId,
        distance_m: res ? Number(res.distance.toFixed(2)) : null,
        flight_time_s: Number(s.flightTime.toFixed(2)),
        score: res ? res.score : null,
        thermal_combo: res ? res.thermalCombo : s.thermalCombo,
        end_reason: res ? res.endReason : 'no_result',
      });
    }
  }

  const envFirstCounts = Object.fromEntries(
    PRESET_IDS.map((id) => [
      id,
      { preset: id, distance_1st: 0, score_1st: 0, flight_time_1st: 0 },
    ]),
  );
  const envRankings = [];
  for (const sc of ENV_SCENARIOS) {
    for (const cs of sc.cases) {
      const yawKey = Number(cs.yaw.toFixed(2));
      const group = envSweepRuns.filter(
        (r) =>
          r.scenario === sc.id &&
          r.charge === cs.charge &&
          r.elevation_label === cs.elev.label &&
          r.yaw_rad === yawKey,
      );
      const distRank = rankByMetric(group, 'distance_m');
      const scoreRank = rankByMetric(group, 'score');
      const timeRank = rankByMetric(group, 'flight_time_s');
      for (const p of distRank.firstPresets) envFirstCounts[p].distance_1st += 1;
      for (const p of scoreRank.firstPresets) envFirstCounts[p].score_1st += 1;
      for (const p of timeRank.firstPresets) envFirstCounts[p].flight_time_1st += 1;
      envRankings.push({
        scenario: sc.id,
        axis: sc.axis,
        charge: cs.charge,
        elevation_label: cs.elev.label,
        yaw_rad: yawKey,
        distance_1st_preset: distRank.firstPresets.join('/'),
        distance_1st_m: distRank.firstVal,
        distance_2nd_preset: distRank.secondPresets.join('/'),
        distance_2nd_m: distRank.secondVal,
        score_1st_preset: scoreRank.firstPresets.join('/'),
        score_1st_val: scoreRank.firstVal,
        flight_time_1st_preset: timeRank.firstPresets.join('/'),
        flight_time_1st_s: timeRank.firstVal,
      });
    }
  }
  const envFirstCountList = PRESET_IDS.map((id) => envFirstCounts[id]);
  const combinedFirstCountList = PRESET_IDS.map((id) => ({
    preset: id,
    distance_1st_total: firstCounts[id].distance_1st_total + envFirstCounts[id].distance_1st,
    score_1st_total: firstCounts[id].score_1st_total + envFirstCounts[id].score_1st,
    flight_time_1st_total: firstCounts[id].flight_time_1st_total + envFirstCounts[id].flight_time_1st,
  }));

  const firstCountList = PRESET_IDS.map((id) => firstCounts[id]);
  const sweepConfig = {
    charges: SWEEP_CHARGES,
    power_speeds_ms: SWEEP_CHARGES.map((c, idx) => ({ charge: c, power_level: idx + 1, speed_ms: POWER_SPEED[idx + 1] })),
    elevations: SWEEP_ELEVATIONS.map((e) => ({ label: e.label, rad: Number(e.rad.toFixed(4)) })),
    yaw_rad: CONDITION.yawRad,
    total_conditions: SWEEP_CHARGES.length * SWEEP_ELEVATIONS.length,
    total_stage_conditions: STAGES.length * SWEEP_CHARGES.length * SWEEP_ELEVATIONS.length,
    total_flights: sweepRuns.length,
  };

  // 投げる強さ別スイープ（ゲーム内 3.5〜9.5 m/s ＋ 高パワー帯 11.5〜16.0 m/s、仰角 8.6deg）の集計
  const powerSweepRankings = [];
  const powerCurveSummary = [];
  for (const stage of STAGES) {
    for (const sp of POWER_SWEEP_SPEEDS) {
      const group = powerSweepRuns.filter((r) => r.stage === stage.id && r.speed_ms === sp);
      const distRank = rankByMetric(group, 'distance_m');
      powerSweepRankings.push({
        stage: stage.id,
        speed_ms: sp,
        band: POWER_SPEED.includes(sp) ? 'in_game' : 'high_power',
        distance_1st_preset: distRank.firstPresets.join('/'),
        distance_1st_m: distRank.firstVal,
        distance_2nd_preset: distRank.secondPresets.join('/'),
        distance_2nd_m: distRank.secondVal,
      });
    }
    for (const presetId of PRESET_IDS) {
      const series = POWER_SWEEP_SPEEDS.map((sp) =>
        powerSweepRuns.find((r) => r.stage === stage.id && r.preset === presetId && r.speed_ms === sp),
      ).filter(Boolean);
      let peakRow = null;
      for (const row of series) {
        if (typeof row.distance_m === 'number' && (!peakRow || row.distance_m > peakRow.distance_m)) {
          peakRow = row;
        }
      }
      const inGameMax = series.find((r) => r.speed_ms === 9.5);
      const topSpeed = series[series.length - 1];
      powerCurveSummary.push({
        stage: stage.id,
        preset: presetId,
        peak_speed_ms: peakRow ? peakRow.speed_ms : null,
        peak_distance_m: peakRow ? peakRow.distance_m : null,
        dist_at_9_5_ms: inGameMax ? inGameMax.distance_m : null,
        dist_at_max_speed_m: topSpeed ? topSpeed.distance_m : null,
        delta_from_peak_at_9_5_m:
          peakRow && inGameMax && typeof inGameMax.distance_m === 'number'
            ? Number((inGameMax.distance_m - peakRow.distance_m).toFixed(2))
            : null,
        delta_from_peak_at_max_m:
          peakRow && topSpeed && typeof topSpeed.distance_m === 'number'
            ? Number((topSpeed.distance_m - peakRow.distance_m).toFixed(2))
            : null,
        max_flex_at_9_5_deg: inGameMax ? inGameMax.max_flex_deg : null,
        plastic_flex_at_9_5_deg: inGameMax ? inGameMax.plastic_flex_deg : null,
        max_flex_at_max_deg: topSpeed ? topSpeed.max_flex_deg : null,
        plastic_flex_at_max_deg: topSpeed ? topSpeed.plastic_flex_deg : null,
      });
    }
  }

  const uniqueDist1stGrid = Array.from(new Set(sweepRankings.map((r) => r.distance_1st_preset).filter(Boolean)));
  const uniqueDist1stPower = Array.from(new Set(powerSweepRankings.map((r) => r.distance_1st_preset).filter(Boolean)));
  const uniqueDist1stEnv = Array.from(new Set(envRankings.map((r) => r.distance_1st_preset).filter(Boolean)));
  const uniqueTime1stAll = Array.from(
    new Set([...sweepRankings, ...envRankings].map((r) => r.flight_time_1st_preset).filter(Boolean)),
  );
  const uniqueDist1stAll = Array.from(
    new Set([...sweepRankings, ...envRankings].map((r) => r.distance_1st_preset).filter(Boolean)),
  );

  // 折り方の全組み合わせ（81通り）× 3ステージ × 25投擲条件（全75条件）の1位回数集計
  const foldFirstCountsMap = new Map();
  for (const r of ALL_FOLD_RECIPES) {
    const rKey = recipeKey(r);
    foldFirstCountsMap.set(rKey, {
      recipe_key: rKey,
      matched_preset: presetIdForRecipe(r),
      nose: r.nose,
      folds: r.folds,
      wing: r.wing,
      tip: r.tip,
      distance_1st_total: 0,
      distance_1st_by_stage: Object.fromEntries(STAGES.map((st) => [st.id, 0])),
      score_1st_total: 0,
      flight_time_1st_total: 0,
    });
  }
  const foldRankings = [];
  for (const stage of STAGES) {
    for (const charge of SWEEP_CHARGES) {
      for (const elev of SWEEP_ELEVATIONS) {
        const subset = foldSweepRuns.filter(
          (r) => r.stage === stage.id && r.charge === charge && r.elevation_label === elev.label,
        );
        const distRank = rankByMetric(subset, 'distance_m');
        const scoreRank = rankByMetric(subset, 'score');
        const timeRank = rankByMetric(subset, 'flight_time_s');
        for (const k of distRank.firstPresets) {
          const rec = foldFirstCountsMap.get(k);
          if (rec) {
            rec.distance_1st_total += 1;
            rec.distance_1st_by_stage[stage.id] += 1;
          }
        }
        for (const k of scoreRank.firstPresets) {
          const rec = foldFirstCountsMap.get(k);
          if (rec) rec.score_1st_total += 1;
        }
        for (const k of timeRank.firstPresets) {
          const rec = foldFirstCountsMap.get(k);
          if (rec) rec.flight_time_1st_total += 1;
        }
        foldRankings.push({
          stage: stage.id,
          charge,
          elevation_label: elev.label,
          distance_1st_recipe: distRank.firstPresets.join('/'),
          distance_1st_m: distRank.firstVal,
          score_1st_recipe: scoreRank.firstPresets.join('/'),
          score_1st_val: scoreRank.firstVal,
          flight_time_1st_recipe: timeRank.firstPresets.join('/'),
          flight_time_1st_s: timeRank.firstVal,
        });
      }
    }
  }
  const foldFirstCountList = Array.from(foldFirstCountsMap.values()).sort(
    (a, b) =>
      b.distance_1st_total - a.distance_1st_total ||
      b.score_1st_total - a.score_1st_total ||
      b.flight_time_1st_total - a.flight_time_1st_total ||
      a.recipe_key.localeCompare(b.recipe_key),
  );
  const foldAxisCounts = {
    nose: NOSE_FOLDS.map((v) => ({
      value: v,
      distance_1st: foldFirstCountList.filter((c) => c.nose === v).reduce((a, c) => a + c.distance_1st_total, 0),
      score_1st: foldFirstCountList.filter((c) => c.nose === v).reduce((a, c) => a + c.score_1st_total, 0),
      flight_time_1st: foldFirstCountList.filter((c) => c.nose === v).reduce((a, c) => a + c.flight_time_1st_total, 0),
    })),
    folds: FOLD_COUNTS.map((v) => ({
      value: String(v),
      distance_1st: foldFirstCountList.filter((c) => c.folds === v).reduce((a, c) => a + c.distance_1st_total, 0),
      score_1st: foldFirstCountList.filter((c) => c.folds === v).reduce((a, c) => a + c.score_1st_total, 0),
      flight_time_1st: foldFirstCountList.filter((c) => c.folds === v).reduce((a, c) => a + c.flight_time_1st_total, 0),
    })),
    wing: WING_FOLDS.map((v) => ({
      value: v,
      distance_1st: foldFirstCountList.filter((c) => c.wing === v).reduce((a, c) => a + c.distance_1st_total, 0),
      score_1st: foldFirstCountList.filter((c) => c.wing === v).reduce((a, c) => a + c.score_1st_total, 0),
      flight_time_1st: foldFirstCountList.filter((c) => c.wing === v).reduce((a, c) => a + c.flight_time_1st_total, 0),
    })),
    tip: TIP_FOLDS.map((v) => ({
      value: v,
      distance_1st: foldFirstCountList.filter((c) => c.tip === v).reduce((a, c) => a + c.distance_1st_total, 0),
      score_1st: foldFirstCountList.filter((c) => c.tip === v).reduce((a, c) => a + c.score_1st_total, 0),
      flight_time_1st: foldFirstCountList.filter((c) => c.tip === v).reduce((a, c) => a + c.flight_time_1st_total, 0),
    })),
  };
  const uniqueFoldDist1st = Array.from(new Set(foldRankings.map((r) => r.distance_1st_recipe).filter(Boolean)));
  const uniqueFoldTime1st = Array.from(new Set(foldRankings.map((r) => r.flight_time_1st_recipe).filter(Boolean)));

  if (jsonOutPath) {
    fs.mkdirSync(path.dirname(jsonOutPath), { recursive: true });
    fs.writeFileSync(
      jsonOutPath,
      JSON.stringify(
        {
          condition: CONDITION,
          presets: presetSpecs,
          runs,
          sweep: {
            config: sweepConfig,
            first_counts: firstCountList,
            unique_distance_1st_presets: uniqueDist1stGrid,
            rankings: sweepRankings,
            runs: sweepRuns,
          },
          env_sweep: {
            total_conditions: envRankings.length,
            total_flights: envSweepRuns.length,
            unique_distance_1st_presets: uniqueDist1stEnv,
            first_counts: envFirstCountList,
            rankings: envRankings,
            runs: envSweepRuns,
          },
          combined_first_counts: {
            total_conditions: sweepRankings.length + envRankings.length,
            unique_distance_1st_presets: uniqueDist1stAll,
            unique_flight_time_1st_presets: uniqueTime1stAll,
            counts: combinedFirstCountList,
          },
          power_sweep: {
            speeds_ms: POWER_SWEEP_SPEEDS,
            elevation_rad: CONDITION.elevationRad,
            unique_distance_1st_presets: uniqueDist1stPower,
            rankings: powerSweepRankings,
            curve_summary: powerCurveSummary,
            runs: powerSweepRuns,
          },
          fold_sweep: {
            total_recipes: ALL_FOLD_RECIPES.length,
            total_conditions: foldRankings.length,
            total_flights: foldSweepRuns.length,
            unique_distance_1st_recipes: uniqueFoldDist1st,
            unique_flight_time_1st_recipes: uniqueFoldTime1st,
            first_counts: foldFirstCountList,
            axis_counts: foldAxisCounts,
            rankings: foldRankings,
          },
        },
        null,
        2,
      ),
      'utf8',
    );
  }

  const lines = [];
  lines.push('### 測定条件（標準条件）');
  lines.push(`- charge: ${CONDITION.charge}`);
  lines.push(`- elevation_rad: ${CONDITION.elevationRad}`);
  lines.push(`- yaw_rad: ${CONDITION.yawRad}`);
  lines.push(`- step_dt_sec: ${CONDITION.stepDt.toFixed(6)}`);
  lines.push(`- max_sim_time_sec: ${CONDITION.maxSimTimeSec}`);
  lines.push('');

  lines.push('### 機体プリセット諸元・構造剛性');
  lines.push('| preset | mass_g | span_mm | length_mm | aspect_ratio | effective_ar | sweep_deg | stall_start_deg | lift_slope | static_margin | elevator_trim_deg | bending_stiffness_Nm_rad | torsional_stiffness_Nm_rad | yield_angle_deg | natural_freq_rad_s | root_chord_mm | root_wing_ply | keel_depth_mm | winglet_height_mm |');
  lines.push('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
  for (const p of presetSpecs) {
    lines.push(
      `| ${p.preset} | ${p.mass_g.toFixed(3)} | ${p.span_mm.toFixed(1)} | ${p.length_mm.toFixed(1)} | ${p.aspect_ratio.toFixed(3)} | ${p.effective_ar.toFixed(3)} | ${p.sweep_deg.toFixed(1)} | ${p.stall_start_deg.toFixed(1)} | ${p.lift_slope.toFixed(3)} | ${p.static_margin.toFixed(4)} | ${p.elevator_trim_deg.toFixed(2)} | ${p.bending_stiffness_Nm_rad.toFixed(4)} | ${p.torsional_stiffness_Nm_rad.toFixed(4)} | ${p.yield_angle_deg.toFixed(2)} | ${p.natural_freq_rad_s.toFixed(1)} | ${p.root_chord_mm.toFixed(1)} | ${p.root_wing_ply.toFixed(2)} | ${p.keel_depth_mm.toFixed(1)} | ${p.winglet_height_mm.toFixed(1)} |`,
    );
  }
  lines.push('');

  lines.push('### ステージ × 機体 飛行測定結果（基本）');
  lines.push('| stage | preset | distance_m | max_alt_m | flight_time_s | thermal_combo | score | end_reason | end_x_m | end_y_m | end_z_m | max_flex_deg | plastic_flex_deg | max_twist_deg | peak_moment_mNm | sim_wall_ms |');
  lines.push('| --- | --- | ---: | ---: | ---: | ---: | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
  for (const r of runs) {
    lines.push(
      `| ${r.stage} | ${r.preset} | ${r.distance_m === null ? 'null' : r.distance_m.toFixed(2)} | ${r.max_alt_m.toFixed(2)} | ${r.flight_time_s.toFixed(2)} | ${r.thermal_combo} | ${r.score === null ? 'null' : r.score} | ${r.end_reason} | ${r.end_x_m.toFixed(2)} | ${r.end_y_m.toFixed(2)} | ${r.end_z_m.toFixed(2)} | ${r.max_flex_deg.toFixed(2)} | ${r.plastic_flex_deg.toFixed(2)} | ${r.max_twist_deg.toFixed(2)} | ${r.peak_moment_mNm.toFixed(3)} | ${r.sim_wall_ms.toFixed(1)} |`,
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
  lines.push('');

  lines.push('### 投げる強さごとの距離・たわみ変化（ゲーム内 3.5〜9.5 m/s ＋ 高パワー帯 11.5〜16.0 m/s / 仰角 8.6deg）');
  lines.push(`- speeds_ms: ${POWER_SWEEP_SPEEDS.join(', ')}`);
  lines.push(`- unique_distance_1st_presets (${uniqueDist1stPower.length}): ${uniqueDist1stPower.join(', ')}`);
  lines.push('');
  lines.push('#### 強さごとの1位・2位表（ステージ × 初速）');
  lines.push('| stage | speed_ms | band | dist_1st | dist_1st_m | dist_2nd | dist_2nd_m |');
  lines.push('| --- | ---: | --- | --- | ---: | --- | ---: |');
  for (const r of powerSweepRankings) {
    lines.push(
      `| ${r.stage} | ${r.speed_ms.toFixed(1)} | ${r.band} | ${r.distance_1st_preset} | ${r.distance_1st_m === null ? 'null' : r.distance_1st_m.toFixed(2)} | ${r.distance_2nd_preset} | ${r.distance_2nd_m === null ? 'null' : r.distance_2nd_m.toFixed(2)} |`,
    );
  }
  lines.push('');

  lines.push('#### 機体ごとのピーク初速・頭打ち／低下サマリ（ステージ × 機体）');
  lines.push('| stage | preset | peak_speed_ms | peak_dist_m | dist_9.5ms | Δfrom_peak_9.5m | dist_16.0ms | Δfrom_peak_16.0m | max_flex_9.5deg | plastic_9.5deg | max_flex_16.0deg | plastic_16.0deg |');
  lines.push('| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
  for (const s of powerCurveSummary) {
    lines.push(
      `| ${s.stage} | ${s.preset} | ${s.peak_speed_ms === null ? 'null' : s.peak_speed_ms.toFixed(1)} | ${s.peak_distance_m === null ? 'null' : s.peak_distance_m.toFixed(2)} | ${s.dist_at_9_5_ms === null ? 'null' : s.dist_at_9_5_ms.toFixed(2)} | ${s.delta_from_peak_at_9_5_m === null ? 'null' : s.delta_from_peak_at_9_5_m.toFixed(2)} | ${s.dist_at_max_speed_m === null ? 'null' : s.dist_at_max_speed_m.toFixed(2)} | ${s.delta_from_peak_at_max_m === null ? 'null' : s.delta_from_peak_at_max_m.toFixed(2)} | ${s.max_flex_at_9_5_deg === null ? 'null' : s.max_flex_at_9_5_deg.toFixed(2)} | ${s.plastic_flex_at_9_5_deg === null ? 'null' : s.plastic_flex_at_9_5_deg.toFixed(2)} | ${s.max_flex_at_max_deg === null ? 'null' : s.max_flex_at_max_deg.toFixed(2)} | ${s.plastic_flex_at_max_deg === null ? 'null' : s.plastic_flex_at_max_deg.toFixed(2)} |`,
    );
  }
  lines.push('');

  for (const stage of STAGES) {
    lines.push(`#### 強さ別 距離・たわみ一覧（${stage.id}）`);
    lines.push(`| preset | ${POWER_SWEEP_SPEEDS.map((sp) => `${sp.toFixed(1)}m/s (dist / flex / plastic)`).join(' | ')} |`);
    lines.push(`| --- | ${POWER_SWEEP_SPEEDS.map(() => '---').join(' | ')} |`);
    for (const presetId of PRESET_IDS) {
      const cells = POWER_SWEEP_SPEEDS.map((sp) => {
        const row = powerSweepRuns.find((r) => r.stage === stage.id && r.preset === presetId && r.speed_ms === sp);
        if (!row) return 'n/a';
        return `${row.distance_m === null ? 'null' : row.distance_m.toFixed(1)}m / ${row.max_flex_deg.toFixed(1)}° / ${row.plastic_flex_deg.toFixed(1)}°`;
      });
      lines.push(`| ${presetId} | ${cells.join(' | ')} |`);
    }
    lines.push('');
  }

  lines.push('### 投擲条件スイープ測定条件');
  lines.push(`- charges (powerLevel 1..5): ${SWEEP_CHARGES.join(', ')} (speed_ms: ${SWEEP_CHARGES.map((_, i) => POWER_SPEED[i + 1]).join(', ')})`);
  lines.push(`- elevations: ${SWEEP_ELEVATIONS.map((e) => `${e.label} (${e.rad.toFixed(4)} rad)`).join(', ')}`);
  lines.push(`- yaw_rad: ${CONDITION.yawRad}`);
  lines.push(`- total_stage_conditions: ${sweepConfig.total_stage_conditions} (${STAGES.length} stages × ${sweepConfig.total_conditions} conditions)`);
  lines.push(`- total_flights: ${sweepConfig.total_flights}`);
  lines.push(`- unique_distance_1st_presets (${uniqueDist1stGrid.length}): ${uniqueDist1stGrid.join(', ')}`);
  lines.push('');

  lines.push('### 機体ごとの1位回数（条件 × ステージ 全75組合せ）');
  lines.push('| preset | dist_1st_total | dist_1st_schoolyard | dist_1st_yard | dist_1st_gym | score_1st_total | score_1st_schoolyard | score_1st_yard | score_1st_gym | time_1st_total | time_1st_schoolyard | time_1st_yard | time_1st_gym |');
  lines.push('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
  for (const c of firstCountList) {
    lines.push(
      `| ${c.preset} | ${c.distance_1st_total} | ${c.distance_1st_by_stage.schoolyard} | ${c.distance_1st_by_stage.yard} | ${c.distance_1st_by_stage.gym} | ${c.score_1st_total} | ${c.score_1st_by_stage.schoolyard} | ${c.score_1st_by_stage.yard} | ${c.score_1st_by_stage.gym} | ${c.flight_time_1st_total} | ${c.flight_time_1st_by_stage.schoolyard} | ${c.flight_time_1st_by_stage.yard} | ${c.flight_time_1st_by_stage.gym} |`,
    );
  }
  lines.push('');

  lines.push('### 条件 × ステージ 1位・2位表');
  lines.push('| stage | charge | elevation | dist_1st | dist_1st_m | dist_2nd | dist_2nd_m | score_1st | score_1st_val | time_1st | time_1st_s |');
  lines.push('| --- | ---: | ---: | --- | ---: | --- | ---: | --- | ---: | --- | ---: |');
  for (const r of sweepRankings) {
    lines.push(
      `| ${r.stage} | ${r.charge.toFixed(1)} | ${r.elevation_label} | ${r.distance_1st_preset} | ${r.distance_1st_m === null ? 'null' : r.distance_1st_m.toFixed(2)} | ${r.distance_2nd_preset} | ${r.distance_2nd_m === null ? 'null' : r.distance_2nd_m.toFixed(2)} | ${r.score_1st_preset} | ${r.score_1st_val === null ? 'null' : r.score_1st_val} | ${r.flight_time_1st_preset} | ${r.flight_time_1st_s === null ? 'null' : r.flight_time_1st_s.toFixed(2)} |`,
    );
  }
  lines.push('');

  lines.push(`### 拡張条件スイープ（風・投擲向き yaw・空間制約：全${envRankings.length}条件）`);
  lines.push(`- total_conditions: ${envRankings.length}`);
  lines.push(`- total_flights: ${envSweepRuns.length}`);
  lines.push(`- unique_distance_1st_presets (${uniqueDist1stEnv.length}): ${uniqueDist1stEnv.join(', ')}`);
  lines.push('');
  lines.push('#### 機体ごとの1位回数（拡張条件スイープ）');
  lines.push('| preset | dist_1st | score_1st | time_1st |');
  lines.push('| --- | ---: | ---: | ---: |');
  for (const c of envFirstCountList) {
    lines.push(`| ${c.preset} | ${c.distance_1st} | ${c.score_1st} | ${c.flight_time_1st} |`);
  }
  lines.push('');
  lines.push('#### 拡張条件ごとの1位・2位表');
  lines.push('| scenario | axis | charge | elevation | yaw_rad | dist_1st | dist_1st_m | dist_2nd | dist_2nd_m | score_1st | score_1st_val | time_1st | time_1st_s |');
  lines.push('| --- | --- | ---: | ---: | ---: | --- | ---: | --- | ---: | --- | ---: | --- | ---: |');
  for (const r of envRankings) {
    lines.push(
      `| ${r.scenario} | ${r.axis} | ${r.charge.toFixed(1)} | ${r.elevation_label} | ${r.yaw_rad.toFixed(2)} | ${r.distance_1st_preset} | ${r.distance_1st_m === null ? 'null' : r.distance_1st_m.toFixed(2)} | ${r.distance_2nd_preset} | ${r.distance_2nd_m === null ? 'null' : r.distance_2nd_m.toFixed(2)} | ${r.score_1st_preset} | ${r.score_1st_val === null ? 'null' : r.score_1st_val} | ${r.flight_time_1st_preset} | ${r.flight_time_1st_s === null ? 'null' : r.flight_time_1st_s.toFixed(2)} |`,
    );
  }
  lines.push('');

  lines.push(`### 全条件合算 機体ごとの1位回数（全${sweepRankings.length + envRankings.length}条件）`);
  lines.push(`- unique_distance_1st_presets (${uniqueDist1stAll.length}): ${uniqueDist1stAll.join(', ')}`);
  lines.push(`- unique_flight_time_1st_presets (${uniqueTime1stAll.length}): ${uniqueTime1stAll.join(', ')}`);
  lines.push('| preset | dist_1st_total | score_1st_total | time_1st_total |');
  lines.push('| --- | ---: | ---: | ---: |');
  for (const c of combinedFirstCountList) {
    lines.push(`| ${c.preset} | ${c.distance_1st_total} | ${c.score_1st_total} | ${c.flight_time_1st_total} |`);
  }
  lines.push('');

  lines.push(`### 折り方の組み合わせ別 投擲条件スイープ 1位回数（全${ALL_FOLD_RECIPES.length}組合せ × 全${foldRankings.length}条件）`);
  lines.push(`- total_recipes: ${ALL_FOLD_RECIPES.length} (nose 3 × folds 3 × wing 3 × tip 3)`);
  lines.push(`- total_conditions: ${foldRankings.length} (${STAGES.length} stages × ${sweepConfig.total_conditions} conditions)`);
  lines.push(`- total_flights: ${foldSweepRuns.length}`);
  lines.push(`- unique_distance_1st_recipes: ${uniqueFoldDist1st.length}`);
  lines.push(`- unique_flight_time_1st_recipes: ${uniqueFoldTime1st.length}`);
  lines.push('');
  lines.push('#### 1位獲得 折り方組み合わせ一覧（距離・スコア・滞空時間のいずれかで1位を1回以上獲得＋代表7レシピ）');
  lines.push('| recipe_key | preset | nose | folds | wing | tip | dist_1st | schoolyard | yard | gym | score_1st | time_1st |');
  lines.push('| --- | --- | --- | ---: | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |');
  for (const c of foldFirstCountList) {
    if (c.distance_1st_total === 0 && c.score_1st_total === 0 && c.flight_time_1st_total === 0 && !c.matched_preset) continue;
    lines.push(
      `| ${c.recipe_key} | ${c.matched_preset ?? '-'} | ${c.nose} | ${c.folds} | ${c.wing} | ${c.tip} | ${c.distance_1st_total} | ${c.distance_1st_by_stage.schoolyard} | ${c.distance_1st_by_stage.yard} | ${c.distance_1st_by_stage.gym} | ${c.score_1st_total} | ${c.flight_time_1st_total} |`,
    );
  }
  lines.push('');
  lines.push('#### 折り方の軸別 1位回数集計（全75条件）');
  lines.push('| axis | option | dist_1st | score_1st | time_1st |');
  lines.push('| --- | --- | ---: | ---: | ---: |');
  for (const [axis, rows] of Object.entries(foldAxisCounts)) {
    for (const r of rows) {
      lines.push(`| ${axis} | ${r.value} | ${r.distance_1st} | ${r.score_1st} | ${r.flight_time_1st} |`);
    }
  }
  lines.push('');

  for (const stage of STAGES) {
    lines.push(`### スイープ詳細（${stage.id}）`);
    lines.push('| charge | elevation | preset | distance_m | flight_time_s | score | thermal_combo | max_flex_deg | plastic_flex_deg | max_twist_deg | end_reason |');
    lines.push('| ---: | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |');
    for (const r of sweepRuns) {
      if (r.stage !== stage.id) continue;
      lines.push(
        `| ${r.charge.toFixed(1)} | ${r.elevation_label} | ${r.preset} | ${r.distance_m === null ? 'null' : r.distance_m.toFixed(2)} | ${r.flight_time_s.toFixed(2)} | ${r.score === null ? 'null' : r.score} | ${r.thermal_combo} | ${r.max_flex_deg.toFixed(2)} | ${r.plastic_flex_deg.toFixed(2)} | ${r.max_twist_deg.toFixed(2)} | ${r.end_reason} |`,
      );
    }
    lines.push('');
  }

  console.log(lines.join('\n'));
} finally {
  await vite.close();
}
