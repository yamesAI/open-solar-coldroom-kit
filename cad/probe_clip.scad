// SPDX-License-Identifier: MIT
// Parametric DS18B20 temperature probe clip (6 mm stainless probe).
// Print in PETG or ASA. Use to secure T_room, T_coil, or T_pcm probes cleanly.

// --- Parametric Dimensions (mm) ---
probe_d = 6.2;       // Standard 6 mm DS18B20 stainless sleeve + tolerance
clip_len = 22;
wall_t = 2.6;
base_w = 24;
screw_d = 3.6;       // M3 / wood screw hole
slot_gap = 4.2;      // Snap-fit opening width
$fn = 36;

module probe_clip() {
  outer_d = probe_d + 2 * wall_t;
  difference() {
    union() {
      // Mounting flange
      translate([-base_w / 2, 0, 0])
        cube([base_w, clip_len, wall_t]);
      // Probe barrel
      translate([0, 0, wall_t + probe_d / 2])
        rotate([-90, 0, 0])
          cylinder(h = clip_len, d = outer_d);
    }
    // Probe bore
    translate([0, -1, wall_t + probe_d / 2])
      rotate([-90, 0, 0])
        cylinder(h = clip_len + 2, d = probe_d);
    // Top snap slot
    translate([-slot_gap / 2, -1, wall_t + probe_d / 2])
      cube([slot_gap, clip_len + 2, outer_d]);
    // Screw holes
    for (x = [-base_w / 2 + 4.5, base_w / 2 - 4.5]) {
      translate([x, clip_len / 2, -1])
        cylinder(h = wall_t + 3, d = screw_d);
    }
  }
}

probe_clip();
