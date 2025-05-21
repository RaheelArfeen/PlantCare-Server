const express = require("express");
const cors = require("cors");
const app = express();
const port = process.env.PORT || 3000;
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
require('dotenv').config();

// MongoDB connection uri
const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.hqacvhm.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
});

app.use(cors());
app.use(express.json());

async function run() {
    try {
        await client.connect();

        const plantsCollection = client.db('plantDB').collection('plants');
        const usersCollection = client.db('plantDB').collection('users');

        // Get all plants
        app.get('/plants', async (req, res) => {
            try {
                const plants = await plantsCollection.find().toArray();
                res.send(plants);
            } catch {
                res.status(500).send({ error: "Failed to fetch plants" });
            }
        });

        // Get plant by ID
        app.get('/plants/:id', async (req, res) => {
            try {
                const plant = await plantsCollection.findOne({ _id: new ObjectId(req.params.id) });
                if (!plant) return res.status(404).send({ message: "Plant not found" });
                res.send(plant);
            } catch {
                res.status(500).send({ error: "Failed to fetch plant" });
            }
        });

        // Add new plant
        app.post('/plants', async (req, res) => {
            try {
                const result = await plantsCollection.insertOne(req.body);
                res.send(result);
            } catch {
                res.status(500).send({ error: "Failed to add plant" });
            }
        });

        // Update plant by ID
        app.put('/plants/:id', async (req, res) => {
            try {
                const result = await plantsCollection.updateOne(
                    { _id: new ObjectId(req.params.id) },
                    { $set: req.body },
                    { upsert: false }
                );
                if (result.matchedCount === 0) return res.status(404).send({ message: "Plant not found" });
                res.send(result);
            } catch {
                res.status(500).send({ error: "Failed to update plant" });
            }
        });

        // Add or update user (upsert)
        app.post('/users', async (req, res) => {
            const { email, displayName, photoURL, lastSignInTime } = req.body;
            if (!email) return res.status(400).send({ error: "Email is required" });

            try {
                const result = await usersCollection.updateOne(
                    { email },
                    { $set: { displayName, photoURL, lastSignInTime } },
                    { upsert: true }
                );
                res.send(result.upsertedCount > 0 ? { message: "New user added", result } : { message: "User info updated", result });
            } catch {
                res.status(500).send({ error: "Failed to add or update user" });
            }
        });

        // Delete user by UID
        app.delete('/users/:uid', async (req, res) => {
            try {
                const result = await usersCollection.deleteOne({ uid: req.params.uid });
                if (result.deletedCount === 0) return res.status(404).send({ message: 'User not found' });
                res.send({ message: 'User deleted successfully', result });
            } catch {
                res.status(500).send({ error: 'Internal Server Error' });
            }
        });

        // Update lastSignInTime for user by email
        app.patch('/users', async (req, res) => {
            try {
                const result = await usersCollection.updateOne(
                    { email: req.body.email },
                    { $set: { lastSignInTime: req.body.lastSignInTime } }
                );
                res.send(result);
            } catch {
                res.status(500).send({ error: "Failed to update user" });
            }
        });

        // Verify MongoDB connection
        await client.db("admin").command({ ping: 1 });
        console.log("Successfully connected to MongoDB!");
    } catch (error) {
        console.error("Error in run():", error);
    }
}
run().catch(console.dir);

// Root route
app.get('/', (req, res) => {
    res.send('plant server is getting hotter.');
});

// Start server
app.listen(port, () => {
    console.log(`plant server is running on port ${port}`);
});
