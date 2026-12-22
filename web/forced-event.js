import { allocateTurnFacilities } from './turn-jobs.js';

// Machines that daily orders have to share: each facility with more order recipes than machines
// that can run them, as `{ facility, names, level, available }`. `available` is 0 when no machine
// can run them at all.
export function sharedForcedFacilities(forcedNames, recipeIndex, facilities) {
    const levelOf = new Map(recipeIndex.map(recipe => [recipe.name, recipe.level || 1]));
    const shared = [];
    for (const [facility, names] of forcedRecipeFacilityDemand(forcedNames, recipeIndex)) {
        const levels = [...new Set([...names].map(name => levelOf.get(name)))].sort((a, b) => a - b);
        const short = levels.map(level => ({
            facility, level,
            names: [...names].filter(name => levelOf.get(name) >= level),
            available: (facilities[facility] || []).reduce((sum, tier) =>
                sum + ((tier.level || 1) >= level ? Math.max(0, Number(tier.count) || 0) : 0), 0),
        })).filter(need => need.names.length > need.available);
        // One notice per facility: recipes that can't run at all matter more than sharing.
        if (short.length) shared.push(short.find(need => need.available === 0) || short[0]);
    }
    return shared;
}

// The machines in a plan where a daily order, or something it's made from, alternates with other
// products, as `{ facility, items }`.
export function alternatingMachines(steps, ownedFor, forcedNames, recipeIndex) {
    const chain = new Set([...forcedRecipeFacilityDemand(forcedNames, recipeIndex).values()].flatMap(names => [...names]));
    const allocations = allocateTurnFacilities(steps, ownedFor, step => step.status === 'producing' && chain.has(step.item_name));
    return [...allocations].flatMap(([facility, machines]) => machines
        .map(jobs => [...new Set(jobs.map(job => job.item))])
        .filter(items => items.length > 1 && items.some(item => chain.has(item)))
        .map(items => ({ facility, items })));
}

// Facilities required by daily event orders, including processor recipes needed for ingredients.
// Growers are alternatives rather than dedicated processing slots, so their chains are not counted.
export function forcedRecipeFacilityDemand(forcedNames, recipeIndex) {
    const recipesByName = new Map(recipeIndex.map(recipe => [recipe.name, recipe]));
    const required = new Map();
    const seen = new Set();
    const visit = name => {
        if (seen.has(name)) return;
        seen.add(name);
        const recipe = recipesByName.get(name);
        if (!recipe) return;
        if (!required.has(recipe.facility)) required.set(recipe.facility, new Set());
        required.get(recipe.facility).add(recipe.name);
        for (const ingredient of recipe.ingredients || []) {
            const source = recipesByName.get(ingredient);
            if (source?.ingredients?.length) visit(source.name);
        }
    };
    for (const name of forcedNames) visit(name);
    return required;
}
