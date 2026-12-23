// SPDX-License-Identifier: MIT
// Parametric wall-mount controller enclosure for Open Solar Cold Room Kit (v1).
// Print in PETG or ASA (do NOT use PLA outdoors or near warm condensers).
// Mount OUTSIDE the insulated cold chamber (R290 flammable refrigerant safety).

// --- Parametric Dimensions (mm) ---
inner_w = 115;       // Fits ESP32 or Pico 2 + 1.3" OLED + terminal block
inner_h = 85;
inner_d = 42;
wall_t = 3.0;
ear_w = 14;
mount_hole_d = 4.5;  // M4 mounting screws
gland_d = 12.5;      // PG7 cable gland cutouts on bottom face (drip-safe)
$fn = 36;

module enclosure_body() {
  outer_w = inner_w + 2 * wall_t;
  outer_h = inner_h + 2 * wall_t;
  outer_d = inner_d + wall_t;

  difference() {
    union() {
      cube([outer_w, outer_h, outer_d]);
      // Side mounting ears
      translate([-ear_w, 10, 0]) cube([ear_w, outer_h - 20, wall_t + 1.5]);
      translate([outer_w, 10, 0]) cube([ear_w, outer_h - 20, wall_t + 1.5]);
    }
    // Inner cavity
    translate([wall_t, wall_t, wall_t])
      cube([inner_w, inner_h, inner_d + 2]);

    // Bottom cable gland holes (keep entries on bottom for drip/splash protection)
    for (x = [outer_w * 0.25, outer_w * 0.5, outer_w * 0.75]) {
      translate([x, -1, outer_d * 0.5])
        rotate([-90, 0, 0])
          cylinder(h = wall_t + 4, d = gland_d);
    }

    // Mounting screw holes in ears
    for (x = [-ear_w / 2, outer_w + ear_w / 2]) {
      for (y = [22, outer_h - 22]) {
        translate([x, y, -1])
          cylinder(h = wall_t + 5, d = mount_hole_d);
      }
    }
  }
}

enclosure_body();
