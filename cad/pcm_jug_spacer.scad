// SPDX-License-Identifier: MIT
// Parametric airflow spacer clip for Phase Change Material (PCM) HDPE jugs.
// Print in PETG or ASA. Maintains a consistent air channel between frozen PCM jugs
// so cold air circulates evenly through the thermal battery bank.

// --- Parametric Dimensions (mm) ---
jug_gap = 20;        // Airflow channel width between adjacent jugs
clip_h = 28;         // Vertical height of spacer
wall_t = 3.0;
arm_len = 34;        // Gripping flange length along each jug side
vent_hole_d = 10;    // Vertical convection hole diameter
$fn = 32;

module pcm_jug_spacer() {
  difference() {
    union() {
      // Center bridge creating the airflow gap
      translate([-jug_gap / 2, -wall_t / 2, 0])
        cube([jug_gap, wall_t, clip_h]);
      // Left and right jug contact faces (H-profile)
      translate([-jug_gap / 2 - wall_t, -arm_len / 2, 0])
        cube([wall_t, arm_len, clip_h]);
      translate([jug_gap / 2, -arm_len / 2, 0])
        cube([wall_t, arm_len, clip_h]);
    }
    // Air-bleed port in center web
    translate([0, -wall_t, clip_h / 2])
      rotate([-90, 0, 0])
        cylinder(h = wall_t * 2, d = vent_hole_d);
  }
}

pcm_jug_spacer();
