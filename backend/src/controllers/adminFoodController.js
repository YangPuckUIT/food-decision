const Food = require("../models/food");
const { CATEGORIES } = require("../config/foodCategories");
const ApiError = require("../utils/ApiError");

const MEALS = Food.MEALS;
const IMAGE_PATH = /^(?:$|\/images\/foods\/[a-z0-9]+(?:-[a-z0-9]+)*\.(?:png|jpe?g|webp))$/i;
const ID = /^[a-f\d]{24}$/i;

const invalid = field => new ApiError(400, "INVALID_INPUT", `Invalid input: ${field}`);
const isText = (value, max) => typeof value === "string" && value.trim().length > 0 && value.trim().length <= max;
const isIntIn = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
const escapeRegex = text => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Check every field the admin form sends and build a clean food object.
// Unknown fields are ignored, so nobody can write extra data into the database.
function readFood(body) {
    if (!body || typeof body !== "object" || Array.isArray(body)) throw invalid("body");
    const { name, price, category, spicy, fullness, description, calories } = body;
    const cuisine = body.cuisine ?? "Vietnamese";
    const meal = body.meal ?? ["Lunch", "Dinner"];
    const tags = body.tags ?? [];
    const imageUrl = body.imageUrl ?? "";

    if (!isText(name, 80)) throw invalid("name");
    if (!isIntIn(price, 1000, 5000000)) throw invalid("price");
    if (!CATEGORIES.includes(category)) throw invalid("category");
    if (!isIntIn(spicy, 0, 2)) throw invalid("spicy");
    if (!isIntIn(fullness, 1, 3)) throw invalid("fullness");
    if (!isText(description, 300)) throw invalid("description");
    if (!isIntIn(calories, 0, 5000)) throw invalid("calories");
    if (!isText(cuisine, 40)) throw invalid("cuisine");
    if (!Array.isArray(meal) || meal.length === 0 || !meal.every(m => MEALS.includes(m)) || new Set(meal).size !== meal.length) throw invalid("meal");
    if (!Array.isArray(tags) || tags.length > 10 || !tags.every(tag => isText(tag, 30))) throw invalid("tags");
    if (typeof imageUrl !== "string" || !IMAGE_PATH.test(imageUrl.trim())) throw invalid("imageUrl");

    return {
        name: name.trim(), price, category, spicy, fullness, calories,
        description: description.trim(), cuisine: cuisine.trim(), meal,
        tags: [...new Set(tags.map(tag => tag.trim().toLowerCase()))], imageUrl: imageUrl.trim()
    };
}

// Two dishes with the same name (ignoring upper/lower case) are not allowed.
async function rejectDuplicate(name, exceptId) {
    const filter = { name: { $regex: `^${escapeRegex(name)}$`, $options: "i" } };
    if (exceptId) filter._id = { $ne: exceptId };
    if (await Food.exists(filter)) throw new ApiError(409, "DUPLICATE_FOOD", `A dish named "${name}" already exists.`);
}

function readId(req) {
    if (!ID.test(req.params.id)) throw invalid("id");
    return req.params.id.toLowerCase();
}

// GET /api/admin/check: lets the admin page test a key before showing the tools.
function check(req, res) {
    res.json({ data: { ok: true } });
}

// POST /api/foods
async function create(req, res) {
    const food = readFood(req.body);
    await rejectDuplicate(food.name);
    const saved = await Food.create(food);
    res.status(201).json({ data: saved.toObject ? saved.toObject() : saved });
}

// PUT /api/foods/:id (replaces every editable field)
async function update(req, res) {
    const id = readId(req);
    const food = readFood(req.body);
    if (!(await Food.exists({ _id: id }))) throw new ApiError(404, "FOOD_NOT_FOUND", "Food not found.");
    await rejectDuplicate(food.name, id);
    const saved = await Food.findByIdAndUpdate(id, food, { new: true, runValidators: true }).lean();
    if (!saved) throw new ApiError(404, "FOOD_NOT_FOUND", "Food not found.");
    res.json({ data: saved });
}

// DELETE /api/foods/:id
async function remove(req, res) {
    const id = readId(req);
    const deleted = await Food.findByIdAndDelete(id).lean();
    if (!deleted) throw new ApiError(404, "FOOD_NOT_FOUND", "Food not found.");
    res.json({ data: { _id: deleted._id } });
}

module.exports = { check, create, update, remove, readFood };
