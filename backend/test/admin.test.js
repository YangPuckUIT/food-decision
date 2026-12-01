const { test } = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const Food = require("../src/models/food");
const app = require("../src/app");

// Admin routes, tested with model doubles (no MongoDB connection).
test("admin food routes", async t => {
    process.env.ADMIN_KEY = "test-key";
    t.after(() => { delete process.env.ADMIN_KEY; });
    const id = "0000000000000000000000aa";
    let stored = [];
    t.mock.method(Food, "exists", async filter => {
        if (!filter.name) return stored.some(food => food._id === filter._id) ? { _id: filter._id } : null;
        const name = new RegExp(filter.name.$regex, filter.name.$options);
        return stored.some(food => name.test(food.name) && (!filter._id || food._id !== filter._id.$ne)) ? { _id: "x" } : null;
    });
    t.mock.method(Food, "create", async food => { const saved = { _id: id, ...food }; stored.push(saved); return saved; });
    t.mock.method(Food, "findByIdAndUpdate", (foodId, changes) => ({
        async lean() { const food = stored.find(item => item._id === foodId); return food ? Object.assign(food, changes) : null; }
    }));
    t.mock.method(Food, "findByIdAndDelete", foodId => ({
        async lean() { const food = stored.find(item => item._id === foodId); stored = stored.filter(item => item !== food); return food || null; }
    }));

    const server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    t.after(() => new Promise(resolve => server.close(resolve)));
    const base = `http://127.0.0.1:${server.address().port}/api`;
    const call = async (method, path, body, key = "test-key") => {
        const response = await fetch(base + path, { method, headers: { "Content-Type": "application/json", ...(key ? { "X-Admin-Key": key } : {}) },
            ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
        return { status: response.status, body: await response.json() };
    };
    const dish = { name: "Bánh Tráng Trộn", price: 25000, category: "street-snack", spicy: 1, fullness: 1, calories: 350, description: "Rice paper salad." };

    await t.test("key is required and checked", async () => {
        assert.equal((await call("GET", "/admin/check", undefined, null)).status, 401);
        assert.equal((await call("GET", "/admin/check", undefined, "wrong")).status, 401);
        assert.deepEqual((await call("GET", "/admin/check")).body, { data: { ok: true } });
        assert.equal((await call("POST", "/foods", dish, "wrong")).status, 401);
        assert.equal(stored.length, 0);
    });
    await t.test("create fills defaults and rejects bad or duplicate dishes", async () => {
        const created = await call("POST", "/foods", { ...dish, extra: "ignored" });
        assert.equal(created.status, 201);
        assert.equal(created.body.data.cuisine, "Vietnamese");
        assert.deepEqual(created.body.data.meal, ["Lunch", "Dinner"]);
        assert.equal(created.body.data.extra, undefined);
        const duplicate = await call("POST", "/foods", { ...dish, name: "bánh tráng trộn" });
        assert.equal(duplicate.status, 409);
        assert.equal(duplicate.body.error.code, "DUPLICATE_FOOD");
        for (const [field, value] of [["name", " "], ["price", "25000"], ["price", 25.5], ["category", "pizza"], ["spicy", 3], ["fullness", 0], ["imageUrl", "http://evil.example/x.png"]]) {
            const response = await call("POST", "/foods", { ...dish, name: "Other", [field]: value });
            assert.equal(response.status, 400, field);
            assert.equal(response.body.error.message, `Invalid input: ${field}`);
        }
    });
    await t.test("update and delete", async () => {
        const updated = await call("PUT", `/foods/${id}`, { ...dish, price: 30000 });
        assert.equal(updated.status, 200);
        assert.equal(updated.body.data.price, 30000);
        assert.equal((await call("PUT", "/foods/not-an-id", dish)).status, 400);
        assert.equal((await call("PUT", `/foods/${"b".repeat(24)}`, dish)).status, 404);
        assert.deepEqual((await call("DELETE", `/foods/${id}`)).body, { data: { _id: id } });
        assert.equal((await call("DELETE", `/foods/${id}`)).status, 404);
    });
    await t.test("admin is off when ADMIN_KEY is not set", async () => {
        delete process.env.ADMIN_KEY;
        const response = await call("GET", "/admin/check");
        assert.equal(response.status, 503);
        process.env.ADMIN_KEY = "test-key";
    });
});
