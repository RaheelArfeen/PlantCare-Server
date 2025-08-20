const express = require("express");
const cors = require("cors");
const app = express();
const port = process.env.PORT || 3000;
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
require("dotenv").config();
const fakeData = require('./fakeData.json')

// MongoDB connection URI
const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.hqacvhm.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    },
});

app.use(cors());
app.use(express.json());

async function run() {
    try {
        // await client.connect();
        const db = client.db("plantDB");
        const plantsCollection = db.collection("plants");
        const usersCollection = db.collection("users");

        app.get("/plants", async (req, res) => {
            const pipeline = [
                {
                    $addFields: {
                        careLevelOrder: {
                            $switch: {
                                branches: [
                                    { case: { $eq: ["$carelevel", "Easy"] }, then: 1 },
                                    { case: { $eq: ["$carelevel", "Moderate"] }, then: 2 },
                                    { case: { $eq: ["$carelevel", "Difficult"] }, then: 3 },
                                ],
                                default: 4,
                            },
                        },
                    },
                }
            ];

            const plants = await plantsCollection.aggregate(pipeline).toArray();

            const getCareLevelOrder = (level) => {
                if (level === "Easy") return 1;
                if (level === "Moderate") return 2;
                if (level === "Difficult") return 3;
                return 4;
            }

            const updatedFakeData = fakeData.map(item => ({
                ...item,
                careLevelOrder: getCareLevelOrder(item.carelevel),
            }));

            const combined = [...updatedFakeData, ...plants];

            combined.sort((a, b) => a.careLevelOrder - b.careLevelOrder);

            res.send(combined);
        });


        // GET plant by ID
        app.get("/plants/:id", async (req, res) => {
            try {
                const plant = await plantsCollection.findOne({
                    _id: new ObjectId(req.params.id),
                });
                if (!plant)
                    return res.status(404).send({ message: "Plant not found" });
                res.send(plant);
            } catch (error) {
                console.error("Error fetching plant:", error);
                res.status(500).send({ error: "Failed to fetch plant" });
            }
        });

        // POST new plant
        app.post("/plants", async (req, res) => {
            try {
                const result = await plantsCollection.insertOne(req.body);
                res.send(result);
            } catch (error) {
                console.error("Error adding plant:", error);
                res.status(500).send({ error: "Failed to add plant" });
            }
        });

        // PUT update plant by ID
        app.put("/plants/:id", async (req, res) => {
            try {
                const result = await plantsCollection.updateOne(
                    { _id: new ObjectId(req.params.id) },
                    { $set: req.body }
                );
                if (result.matchedCount === 0)
                    return res.status(404).send({ message: "Plant not found" });
                res.send(result);
            } catch (error) {
                console.error("Error updating plant:", error);
                res.status(500).send({ error: "Failed to update plant" });
            }
        });

        // DELETE plant by ID
        app.delete("/plants/:id", async (req, res) => {
            try {
                const id = req.params.id;
                const result = await plantsCollection.deleteOne({ _id: new ObjectId(id) });

                if (result.deletedCount === 0) {
                    return res.status(404).send({ message: "Plant not found" });
                }

                res.send({ message: "Plant deleted successfully" });
            } catch (error) {
                console.error("Error deleting plant:", error);
                res.status(500).send({ error: "Failed to delete plant" });
            }
        });

        // GET all users
        app.get("/users", async (req, res) => {
            try {
                const users = await usersCollection.find().toArray();
                res.send(users);
            } catch (error) {
                console.error("Error fetching users:", error);
                res.status(500).send({ error: "Failed to fetch users" });
            }
        });

        // GET user by email
        app.get("/users/:email", async (req, res) => {
            try {
                const email = req.params.email;
                const user = await usersCollection.findOne({ email });

                if (!user) {
                    return res.status(404).send({ message: "User not found" });
                }

                res.send(user);
            } catch (error) {
                console.error("Error fetching user:", error);
                res.status(500).send({ error: "Failed to fetch user" });
            }
        });

        // POST add or update user (upsert)
        app.post("/users", async (req, res) => {
            const { email, displayName, photoURL, lastSignInTime } = req.body;
            if (!email) return res.status(400).send({ error: "Email is required" });

            try {
                const result = await usersCollection.updateOne(
                    { email },
                    { $set: { displayName, photoURL, lastSignInTime } },
                    { upsert: true }
                );
                res.send(
                    result.upsertedCount > 0
                        ? { message: "New user added", result }
                        : { message: "User updated", result }
                );
            } catch (error) {
                console.error("Error upserting user:", error);
                res.status(500).send({ error: "Failed to add or update user" });
            }
        });

        // DELETE user by email
        app.delete("/users/:email", async (req, res) => {
            const email = req.params.email;

            try {
                const result = await usersCollection.deleteOne({ email: { $regex: `^${email}$`, $options: 'i' } });

                if (result.deletedCount === 0) {
                    return res.status(404).send({ message: "User not found" });
                }

                res.send({ message: "User deleted", result });
            } catch (error) {
                console.error("Error deleting user:", error);
                res.status(500).send({ error: "Failed to delete user" });
            }
        });


        // PATCH update lastSignInTime by email
        app.patch("/users", async (req, res) => {
            try {
                const result = await usersCollection.updateOne(
                    { email: req.body.email },
                    { $set: { lastSignInTime: req.body.lastSignInTime } }
                );
                res.send(result);
            } catch (error) {
                console.error("Error updating user:", error);
                res.status(500).send({ error: "Failed to update user" });
            }
        });

        // Verify connection
        // await client.db("admin").command({ ping: 1 });
        console.log("Connected to MongoDB");
    } finally {
        // Don't close the connection so server remains connected
    }
}

run().catch(console.dir);

// Root route
app.get("/", (req, res) => {
    res.send("Plant server is up and running.");
});

// Start server
app.listen(port, () => {
    console.log(`Server listening on http://localhost:${port}`);
});
