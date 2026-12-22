import test from 'node:test';
import assert from 'node:assert/strict';
import { alternatingMachines, forcedRecipeFacilityDemand, sharedForcedFacilities } from '../web/forced-event.js';

const LOOM = [
    { name: 'stocking', facility: 'Joy Wheel Loom', level: 1, ingredients: ['cotton_fabric'] },
    { name: 'cotton_fabric', facility: 'Joy Wheel Loom', level: 2, ingredients: ['cotton_thread'] },
    { name: 'cotton_thread', facility: 'Joy Wheel Loom', level: 1, ingredients: ['cotton'] },
    { name: 'wool_fabric', facility: 'Joy Wheel Loom', level: 1, ingredients: ['wool'] },
];

test('more order recipes than machines means sharing, and no machine means none available', () => {
    const shared = count => sharedForcedFacilities(['stocking'], LOOM, { 'Joy Wheel Loom': [{ count, level: 2 }] });
    assert.deepEqual(shared(2), [{ facility: 'Joy Wheel Loom', level: 1, names: ['stocking', 'cotton_fabric', 'cotton_thread'], available: 2 }]);
    assert.deepEqual(shared(3), []);
    assert.equal(shared(0)[0].available, 0);
});

test('a recipe above every machine level is reported even when other recipes could share', () => {
    const [need] = sharedForcedFacilities(['stocking'], LOOM, { 'Joy Wheel Loom': [{ count: 1, level: 1 }] });
    assert.deepEqual([need.level, need.names, need.available], [2, ['cotton_fabric'], 0]);
});

test('a plan names the products to alternate, leaving the busy machine alone', () => {
    const row = (item_name, busy_units) => ({ item_name, busy_units, facility: 'Joy Wheel Loom', facility_count: 1, cycle_time: 60, status: 'producing' });
    const steps = [row('cotton_fabric', 0.001), row('cotton_thread', 0.001), row('stocking', 0.004), row('wool_fabric', 0.99)];
    const machines = alternatingMachines(steps, () => 2, ['stocking'], LOOM);
    assert.equal(machines.length, 1);
    assert.deepEqual(new Set(machines[0].items), new Set(['stocking', 'cotton_fabric', 'cotton_thread']));
    assert.deepEqual(alternatingMachines(steps, () => 4, ['stocking'], LOOM), []);
    assert.deepEqual(new Set(alternatingMachines(steps, () => 1, ['stocking'], LOOM)[0].items), new Set(steps.map(s => s.item_name)));
});

test('daily orders count a mill recipe needed for an ingredient', () => {
    const recipes = [
        { name: 'pine_needle_dye', facility: 'Carousel Mill', ingredients: [] },
        { name: 'ginger_dye', facility: 'Carousel Mill', ingredients: [] },
        { name: 'gingerbread_base', facility: 'Blazing Stove', ingredients: ['wheatmeal'] },
        { name: 'wheatmeal', facility: 'Carousel Mill', ingredients: ['wheat'] },
        { name: 'wheat', facility: 'Farmland', ingredients: [] },
    ];
    const demand = forcedRecipeFacilityDemand(['pine_needle_dye', 'ginger_dye', 'gingerbread_base'], recipes);
    assert.equal(demand.get('Carousel Mill').size, 3);
    assert.deepEqual([...demand.get('Carousel Mill')], ['pine_needle_dye', 'ginger_dye', 'wheatmeal']);
    assert.equal(demand.get('Blazing Stove').size, 1);
    assert.equal(demand.has('Farmland'), false);
    assert.equal(demand.get('Carousel Mill').size > 2, true);
});

test('shared processor ingredients count once across daily orders', () => {
    const recipes = [
        { name: 'daily_a', facility: 'Carousel Mill', ingredients: ['cotton_fabric'] },
        { name: 'daily_b', facility: 'Carousel Mill', ingredients: ['cotton_fabric'] },
        { name: 'cotton_fabric', facility: 'Carousel Mill', ingredients: ['cotton_thread'] },
        { name: 'cotton_thread', facility: 'Spinning Wheel', ingredients: ['cotton'] },
        { name: 'cotton', facility: 'Farmland', ingredients: [] },
    ];
    const demand = forcedRecipeFacilityDemand(['daily_a', 'daily_b'], recipes);
    assert.equal(demand.get('Carousel Mill').size, 3);
    assert.equal(demand.get('Spinning Wheel').size, 1);
    assert.equal(demand.has('Farmland'), false);
});
