// Add dishes from a JSON file through the admin API (POST /api/foods).
// The backend must be running, and backend/.env must contain ADMIN_KEY.
//
//   node scripts/add-foods.cjs src/data/street-snacks.json
//   node scripts/add-foods.cjs src/data/street-snacks.json https://your-api.onrender.com
//
// Dishes that already exist (same name) are skipped, so running it twice is safe.
require("dotenv").config();
const fs = require("node:fs");
const path = require("node:path");

async function main() {
    const [file, base = `http://localhost:${process.env.PORT || 3000}`] = process.argv.slice(2);
    if (!file) throw new Error("Usage: node scripts/add-foods.cjs <file.json> [api-base-url]");
    if (!process.env.ADMIN_KEY) throw new Error("ADMIN_KEY is missing in backend/.env");

    const foods = JSON.parse(fs.readFileSync(path.resolve(file), "utf8"));
    let added = 0, skipped = 0, failed = 0;
    for (const food of foods) {
        const response = await fetch(`${base.replace(/\/$/, "")}/api/foods`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-Admin-Key": process.env.ADMIN_KEY },
            body: JSON.stringify(food)
        });
        const body = await response.json();
        if (response.status === 201) { added++; console.log(`added    ${food.name}`); }
        else if (response.status === 409) { skipped++; console.log(`skipped  ${food.name} (already exists)`); }
        else { failed++; console.log(`FAILED   ${food.name}: ${body.error?.message || response.status}`); }
    }
    console.log(`\nDone: ${added} added, ${skipped} skipped, ${failed} failed.`);
    if (failed) process.exitCode = 1;
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
