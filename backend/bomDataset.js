// Bill of Materials (BoM) dataset and calculators

const BASE_WAGE_PER_DAY = 1200; // INR

// Component unit costs (INR) and rules
const components = {
  excavation: {
    unit: 'cubic_meter',
    costPerUnit: 800
  },
  sand: {
    unit: 'cubic_meter',
    costPerUnit: 1200
  },
  gravel: {
    unit: 'cubic_meter',
    costPerUnit: 1100
  },
  metal_rebar: {
    unit: 'kg',
    costPerUnit: 70
  },
  cement_bag: {
    unit: 'bag_50kg',
    costPerUnit: 380
  },
  brick: {
    unit: 'unit',
    costPerUnit: 10
  },
  pvc_pipe_110mm: {
    unit: 'meter',
    costPerUnit: 180
  },
  geotextile: {
    unit: 'square_meter',
    costPerUnit: 90
  },
  filter_media: {
    unit: 'cubic_meter',
    costPerUnit: 800
  },
  manhole_cover: {
    unit: 'unit',
    costPerUnit: 1800
  },
  first_flush_diverter: {
    unit: 'unit',
    costPerUnit: 8000
  },
  collection_screen: {
    unit: 'unit',
    costPerUnit: 1200
  },
  storage_tank_plastic: {
    unit: 'liter',
    costPerUnit: 12
  },
  storage_tank_cement: {
    unit: 'liter',
    costPerUnit: 15
  },
  labor_days: {
    unit: 'day',
    costPerUnit: BASE_WAGE_PER_DAY
  },
  supervision: {
    unit: 'day',
    costPerUnit: 2000
  }
};

function round2(n) {
  return Math.round(n * 100) / 100;
}

// Compute BoM for a structure and dimensions (m, liters for volume)
function computeBillOfMaterials(structureType, dimensions, options = {}) {
  const { length, width, depth, volume } = dimensions;
  const soilMultiplier = options.soilMultiplier || 1.0;
  const items = [];

  // Common items
  items.push({ key: 'first_flush_diverter', qty: 1 });
  items.push({ key: 'collection_screen', qty: 1 });

  if (structureType === 'storage_tank') {
    const tankKey = options.tankMaterial === 'cement' ? 'storage_tank_cement' : 'storage_tank_plastic';
    items.push({ key: tankKey, qty: Math.max(500, volume) });
    // Basic piping from roof to tank
    const pipeLen = Math.max(5, Math.min(20, Math.sqrt(volume) / 10 * 8));
    items.push({ key: 'pvc_pipe_110mm', qty: pipeLen });
    // Minimal civil works
    items.push({ key: 'labor_days', qty: 3 });
    items.push({ key: 'supervision', qty: 1 });
  } else if (structureType === 'recharge_pit') {
    const pitVolumeM3 = length * width * depth;
    // Excavation equals volume
    items.push({ key: 'excavation', qty: pitVolumeM3 * soilMultiplier });
    // Filter media layers (60% of volume)
    items.push({ key: 'filter_media', qty: pitVolumeM3 * 0.6 });
    // Geotextile lining (base + walls area)
    const wallArea = 2 * depth * (length + width);
    const baseArea = length * width;
    items.push({ key: 'geotextile', qty: wallArea + baseArea });
    // Piping
    items.push({ key: 'pvc_pipe_110mm', qty: Math.max(6, (length + width)) });
    // Cover
    items.push({ key: 'manhole_cover', qty: 1 });
    // Labor
    items.push({ key: 'labor_days', qty: Math.max(4, pitVolumeM3 * 0.8) });
    items.push({ key: 'supervision', qty: 1 });
  } else if (structureType === 'recharge_trench') {
    const trenchVolumeM3 = length * width * depth;
    items.push({ key: 'excavation', qty: trenchVolumeM3 * soilMultiplier });
    items.push({ key: 'filter_media', qty: trenchVolumeM3 * 0.5 });
    items.push({ key: 'geotextile', qty: (2 * depth * (length + width)) + (length * width) });
    items.push({ key: 'pvc_pipe_110mm', qty: Math.max(8, length) });
    items.push({ key: 'manhole_cover', qty: Math.ceil(length / 10) });
    items.push({ key: 'labor_days', qty: Math.max(5, trenchVolumeM3 * 0.7) });
    items.push({ key: 'supervision', qty: 1 });
  } else if (structureType === 'recharge_shaft') {
    const shaftVolumeM3 = length * width * depth; // length=width=diameter approx
    items.push({ key: 'excavation', qty: shaftVolumeM3 * soilMultiplier });
    items.push({ key: 'filter_media', qty: shaftVolumeM3 * 0.4 });
    items.push({ key: 'geotextile', qty: (2 * depth * (length + width)) + (length * width) });
    items.push({ key: 'pvc_pipe_110mm', qty: 10 });
    items.push({ key: 'manhole_cover', qty: 1 });
    items.push({ key: 'metal_rebar', qty: Math.max(80, depth * 30) });
    items.push({ key: 'cement_bag', qty: Math.max(15, depth * 5) });
    items.push({ key: 'labor_days', qty: Math.max(6, shaftVolumeM3 * 0.9) });
    items.push({ key: 'supervision', qty: 2 });
  }

  // Aggregate totals
  let subtotal = 0;
  const detailed = items.map(it => {
    const meta = components[it.key];
    const qty = round2(it.qty);
    const cost = round2(qty * meta.costPerUnit);
    subtotal += cost;
    return {
      component: it.key,
      unit: meta.unit,
      unit_cost: meta.costPerUnit,
      quantity: qty,
      cost
    };
  });

  // Overheads and contingencies
  const overheads = round2(subtotal * 0.08);
  const contingency = round2(subtotal * 0.1);
  const total = round2(subtotal + overheads + contingency);

  return {
    components: detailed,
    subtotal,
    overheads,
    contingency,
    total
  };
}

function listConstructionComponents() {
  return Object.entries(components).map(([key, meta]) => ({
    key,
    unit: meta.unit,
    costPerUnit: meta.costPerUnit
  }));
}

module.exports = {
  components,
  computeBillOfMaterials,
  listConstructionComponents
};


