import assert from 'node:assert/strict';
import test from 'node:test';

import { simpleSetup, MAX_HOME_LEVEL, LEVEL_UP_COSTS, LEVEL_UP_CHAINS, ANIIMO_MAX } from '../web/facility-config.js';

const countAt = (homeLevel, facility) => simpleSetup(homeLevel).facilities[facility][0].count;

test('Quick Agave unlocks at RV 21 alongside Farmland 8', () => {
    assert.equal(simpleSetup(20).modules.ecological_module, 8);
    assert.equal(simpleSetup(20).facilities.Farmland[0].level, 7);
    for (const rv of [21, 22]) {
        assert.equal(simpleSetup(rv).modules.ecological_module, 9);
        assert.equal(simpleSetup(rv).facilities.Farmland[0].level, 8);
    }
});

test('RV 14 applies the confirmed facility count increases', () => {
    const expected = {
        Well: 3,
        'Tidewhisper Sandcastle': 2,
        'Woodworking Bench': 3,
        'Chimney Kiln': 3,
        'Joy Wheel Loom': 2,
    };

    for (const [facility, count] of Object.entries(expected)) {
        assert.equal(countAt(13, facility), count - 1, `${facility} should keep its RV 13 count`);
        assert.equal(countAt(14, facility), count, `${facility} should increase at RV 14`);
        assert.equal(countAt(15, facility), count, `${facility} should keep its RV 14 count at RV 15`);
    }
});

test('later RV levels apply confirmed maximum facility counts', () => {
    const expectedByLevel = {
        15: { 'Blazing Stove': 2, 'Pickling Jar': 2 },
        16: { 'Nimbus Bed': 2 },
        17: { 'Cooling Unit': 3, 'Dewy House': 2, 'Heat Furnace': 3 },
        18: { 'Chimney Kiln': 4, 'Starfall Hammock': 2, 'Woodworking Bench': 4 },
        19: { Sunlamp: 3, Well: 4 },
    };

    for (const [levelText, facilities] of Object.entries(expectedByLevel)) {
        const level = Number(levelText);
        for (const [facility, count] of Object.entries(facilities)) {
            assert.equal(countAt(level - 1, facility), count - 1, `${facility} should keep its previous maximum through RV ${level - 1}`);
            assert.equal(countAt(level, facility), count, `${facility} should increase at RV ${level}`);
            assert.equal(countAt(20, facility), count, `${facility} should keep its confirmed maximum afterward`);
        }
    }
});

test('RV 20 keeps the RV 19 grower limits', () => {
    assert.equal(countAt(19, 'Farmland'), 40);
    assert.equal(countAt(20, 'Farmland'), 40);
    assert.equal(countAt(19, 'Woodland'), 20);
    assert.equal(countAt(20, 'Woodland'), 20);
});

test('RV 21 to 25 raise the counts the game data lists', () => {
    // RV level: { facility: [count the level before, count from this level on] }
    const expectedByLevel = {
        21: { 'Woodworking Bench': [4, 5], 'Chimney Kiln': [4, 5], 'Crafting Table': [4, 5] },
        23: { 'Floral Windmill': [1, 2] },
        24: { Farmland: [42, 44], Woodland: [21, 22], 'Tidewhisper Sandcastle': [2, 3] },
        25: { 'Nimbus Bed': [2, 3] },
    };
    for (const [levelText, facilities] of Object.entries(expectedByLevel)) {
        const level = Number(levelText);
        for (const [facility, [before, count]] of Object.entries(facilities)) {
            assert.equal(countAt(level - 1, facility), before, `${facility} should keep its count through RV ${level - 1}`);
            assert.equal(countAt(level, facility), count, `${facility} should increase at RV ${level}`);
            assert.equal(countAt(MAX_HOME_LEVEL, facility), count, `${facility} should keep it to RV ${MAX_HOME_LEVEL}`);
        }
    }
});

test('RV 25 is the top level, with its cost, Aniimo cap, modules and facility levels', () => {
    assert.equal(MAX_HOME_LEVEL, 25);
    assert.deepEqual(LEVEL_UP_COSTS[25], { coins: 152970000, items: [['faux_wood_frame', 830], ['ceramoclast_component', 520]] });
    assert.equal(ANIIMO_MAX[MAX_HOME_LEVEL - 1], 50);
    // Each tier-6 level-up item is the last step of its chain.
    for (const [item] of LEVEL_UP_COSTS[23].items) {
        assert.ok(LEVEL_UP_CHAINS.some(chain => chain.at(-1) === item), `${item} ends a chain`);
    }
    const top = simpleSetup(25);
    assert.deepEqual(top.modules, { ecological_module: 10, kitchen_module: 7, resource_detector: 13, crafting_module: 9 });
    assert.equal(simpleSetup(24).modules.resource_detector, 12);
    const levels = { Woodland: 7, 'Tidewhisper Sandcastle': 8, 'Dewy House': 3, 'Nimbus Bed': 4, 'Bouncy Brew Keg': 7, 'Joy Wheel Loom': 6, 'Woodworking Bench': 5, 'Chimney Kiln': 5 };
    for (const [facility, level] of Object.entries(levels)) {
        assert.equal(top.facilities[facility][0].level, level, facility);
    }
    assert.equal(simpleSetup(22).facilities['Chimney Kiln'][0].level, 5);
    assert.equal(simpleSetup(24).facilities['Bouncy Brew Keg'][0].level, 6);
});
