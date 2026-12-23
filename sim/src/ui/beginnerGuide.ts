// SPDX-License-Identifier: MIT
// Interactive Non-Engineer Beginner Walkthrough, Live PCM Jug Recipe, and Printable "Show This to the Shopkeeper" Cards.

import type { SimParams } from '../sim/thermalModel.ts';

export type SkillTier = 'all' | 'easy' | 'shop' | 'pro';

interface ShopkeeperCard {
  id: string;
  name: string;
  qty: string;
  shop: string;
  skill: Exclude<SkillTier, 'all'>;
  skillLabel: string;
  whatItDoes: string;
  clerkScript: string;
  dontBuy: string;
}

const CORE_CARDS: ShopkeeperCard[] = [
  {
    id: 'brain',
    name: 'Tiny Brain Board (ESP32 or Raspberry Pi Pico 2)',
    qty: '1',
    shop: 'Electronics / Robotics / Phone-Repair Supply Shop',
    skill: 'easy',
    skillLabel: '🟢 Anyone Can Do This',
    whatItDoes: 'The $5 mini computer that reads the 3 thermometers and protects the cooling motor.',
    clerkScript: 'I need 1× standard ESP32 DevKit (or Raspberry Pi Pico 2) with USB port and pins already soldered on.',
    dontBuy: 'DO NOT buy a bare chip with no USB port or loose unsoldered pins unless you own a soldering iron.',
  },
  {
    id: 'probes',
    name: 'Waterproof Metal Thermometer Probes (DS18B20)',
    qty: '3 (+ 1 spare)',
    shop: 'Electronics / Aquarium / Solar Water Heater Shop',
    skill: 'easy',
    skillLabel: '🟢 Anyone Can Do This',
    whatItDoes: 'Measures room air, cooling fins (to stop ice jams), and ice-jug temperature.',
    clerkScript: 'I need 3× waterproof stainless-steel DS18B20 digital temperature probes (2–3 m cable) plus one 4.7 kΩ resistor.',
    dontBuy: 'DO NOT buy bare unsealed plastic probes—cold rooms are damp and will corrode them.',
  },
  {
    id: 'door',
    name: 'Magnetic Door Safety Switch (Normally Closed)',
    qty: '1',
    shop: 'Hardware / Security Alarm / Electrical Shop',
    skill: 'easy',
    skillLabel: '🟢 Anyone Can Do This',
    whatItDoes: 'Pauses the fan and beeps if someone forgets to shut the cold room door.',
    clerkScript: 'I need 1× magnetic door contact switch, Normally-Closed (NC) type so it closes when the magnet touches.',
    dontBuy: 'DO NOT buy a Normally-Open (NO) switch—ask the clerk to verify continuity with the magnet touching.',
  },
  {
    id: 'jugs',
    name: 'Food-Grade Plastic Jugs + Kitchen Salt (Thermal Ice Bank)',
    qty: 'See live recipe above',
    shop: 'Local Grocery / Market / Plastics Store',
    skill: 'easy',
    skillLabel: '🟢 Anyone Can Do This',
    whatItDoes: 'Freezes during peak midday sun to hold produce cold all night without huge lithium batteries.',
    clerkScript: 'I need sturdy 5-liter food-grade HDPE plastic water jugs with tight screw caps, plus plain non-iodized salt.',
    dontBuy: 'DO NOT use glass bottles (they shatter when frozen) and NEVER fill plastic jugs above 90% full.',
  },
  {
    id: 'fuse',
    name: 'Main DC Safety Fuse, Isolator Switch & 5 V Step-Down Box',
    qty: '1 set',
    shop: 'Local Solar Panel & Electrical Supply Shop',
    skill: 'shop',
    skillLabel: '🟡 DIY with Care or Local Solar Shop Help',
    whatItDoes: 'Breaks power safely if wires ever touch, and steps battery voltage down to safe 5 V for the brain.',
    clerkScript: 'I need a 60 V+ DC solar fuse/breaker matched to my battery plus a 48–72 V to 5 V DC-DC step-down module.',
    dontBuy: 'DO NOT buy a 12 V / 32 V car blade fuse or 12 V car USB charger for a 24 V/48 V solar battery.',
  },
  {
    id: 'chamber',
    name: 'Insulated Chamber + Mandatory Inside Safety Door Latch',
    qty: '1 room',
    shop: 'Local Carpenter / Cold-Store Panel / Reefer Yard',
    skill: 'shop',
    skillLabel: '🟡 Ask a Local Carpenter / Workshop',
    whatItDoes: 'Keeps afternoon heat out so your solar panels can stay small and affordable.',
    clerkScript: 'I need 100 mm insulated panels (or vapor-sealed EPS/bio-insulation) and an inside push-release walk-in door latch.',
    dontBuy: 'NEVER build a walk-in room with a latch that can lock a person inside!',
  },
  {
    id: 'hvac',
    name: 'Cooling Unit + Outside-Mounted Relay/Contactor',
    qty: '1 unit',
    shop: 'Certified Local Air-Conditioning / Refrigeration (HVAC) Shop',
    skill: 'pro',
    skillLabel: '🔴 Licensed HVAC / Electrical Pro ONLY',
    whatItDoes: 'Pumps heat out of the room. Natural R290/R600a refrigerant is climate-friendly but flammable.',
    clerkScript: 'I need a certified install of a 24 V/48 V DC R290 cooling unit (or local inverter AC) with all relays mounted OUTSIDE the cold box.',
    dontBuy: 'DO NOT open refrigerant pipes, braze tubing, or wire 120 V/230 V mains AC yourself.',
  },
];

export const PHOTO_CHECK_PROMPT = `I am a beginner building an open-source solar cold room controller and have NOT connected compressor power yet. Please check my photo before power-on:
1. Is the controller box clean with NO loose bare copper strands sticking out of terminals?
2. Is the 10 kΩ pull-down safety resistor connected between the compressor signal pin and GND?
3. Do all RED (+) and BLACK (−) low-voltage wires match the + and − markings on the 5 V step-down box?
4. Are the 3 thermometer probes and magnetic door switch securely seated?
Give me a simple PASS or STOP list in plain everyday English.`;

export function renderLivePcmRecipe(params: SimParams): string {
  if (params.pcmKg <= 0) {
    return `
      <strong>PCM Thermal Bank is currently OFF (0 kg).</strong>
      Your build is running battery-only. Slide <em>PCM Thermal Battery Mass</em> up to ~<strong>${Math.round(params.volumeM3 * 20)} kg</strong> to see the exact water/salt jug recipe.
    `;
  }
  const jugSizeL = 5;
  const fillL = 4.4; // ~90% fill to leave freeze expansion headspace
  const jugCount = Math.max(1, Math.ceil(params.pcmKg / fillL));
  const isBrine = params.pcmChemistry === 'brine_4pct';
  const saltPerJugG = isBrine ? Math.round(fillL * 40) : 0;
  const totalSaltKg = ((jugCount * saltPerJugG) / 1000).toFixed(1);

  return `
    <strong>Your Live Ice-Jug Recipe (from Simulator Settings above):</strong>
    Buy <strong>${jugCount}× clean ${jugSizeL}-liter food-grade HDPE plastic jugs</strong>.
    Fill each jug to <strong>${fillL} L (90% full — leave 10% air gap!)</strong> with clean water${
      isBrine
        ? ` + dissolve <strong>${saltPerJugG} g plain non-iodized salt per jug</strong> (${totalSaltKg} kg salt total, freezes at −2.5 °C)`
        : ' (plain water, freezes at 0.0 °C)'
    }. Leave 2 cm airflow gaps between jugs on your shelf!
  `;
}

export function renderShopkeeperCards(filter: SkillTier): string {
  const items = filter === 'all' ? CORE_CARDS : CORE_CARDS.filter((c) => c.skill === filter);
  return items
    .map(
      (c) => `
      <article class="shop-card" data-skill="${c.skill}">
        <div class="shop-card-top">
          <span class="skill-pill skill-${c.skill}">${c.skillLabel}</span>
          <span class="shop-qty">Qty: ${c.qty}</span>
        </div>
        <h3>${c.name}</h3>
        <p class="shop-where"><strong>🏪 Where to go:</strong> ${c.shop}</p>
        <p class="shop-what"><strong>What it does:</strong> ${c.whatItDoes}</p>
        <blockquote class="clerk-quote">
          <span>Show this to the shopkeeper:</span>
          “${c.clerkScript}”
        </blockquote>
        <p class="dont-buy"><strong>⛔ Watch out:</strong> ${c.dontBuy}</p>
      </article>
    `
    )
    .join('');
}
