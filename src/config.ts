// All flight tuning lives here. Units: pixels and seconds at 320x180 base resolution.
export const GAME_W = 320;
export const GAME_H = 180;

export const FLIGHT = {
  gravity: 520,            // downward accel when not gliding
  maxFallSpeed: 210,       // terminal velocity (free fall)

  flapImpulse: 165,        // upward velocity set on each flap
  flapForwardBoost: 18,    // small push in facing direction per flap
  flapStaminaCost: 16,
  flapCooldown: 0.12,      // seconds between flaps

  glideFallSpeed: 34,      // max fall speed while holding flap
  glideGravity: 260,       // accel toward glideFallSpeed while gliding
  glideDrift: 70,          // forward speed glide eases toward when no steer input
  glideDriftAccel: 90,

  airAccel: 340,           // steering accel in air
  airMaxSpeed: 115,
  airDrag: 120,            // horizontal decel with no input (not gliding)

  perchWalkSpeed: 45,      // hop along a perch with A/D
  perchSnapAbove: 7,       // px above perch surface that still snaps on landing
  perchSnapSide: 6,        // px beyond a perch's ends that still counts
  coyoteTime: 0.1,         // after leaving a perch, a takeoff flap is free

  staminaMax: 100,
  staminaRefillPerch: 140, // per second while perched
  takeoffImpulse: 150,     // free flap from a perch
};

export const ZONES = {
  updraftAccel: 620,       // upward accel inside an updraft (beats gravity)
  updraftMaxRise: 120,
  gustAccel: 260,
};

export const CAMERA = { lerp: 0.12, lookAhead: 28 };

/** Ebony's shadow step: distance in px and cooldown in seconds. */
export const SHADOW_STEP = { distance: 56, cooldown: 3 };
export const BLAST = { radius: 56, cooldown: 6 };
/** Albino: instead of slowing the world it speeds itself up, so the day burns this much faster. */
export const ALBINO_DAY_BURN = 3;

export const SLOW_TIME = {
  // Duration is per hatchling type: "slowTime" in src/data/hatchlings.json.
  worldScale: 0.3,         // world speed while active (the crow keeps full speed)
  cooldown: 10,
};

// Day loop: collect items for points; enough points reveal the next resonant object.
export const SCORE = {
  value: { common: 1, uncommon: 2, rare: 4, resonant: 0 } as Record<string, number>,
  keepAtDusk: 0.5,   // share of points carried into the next day
};
