const express = require("express");
const cors = require("cors");
const app = express();
const port = process.env.PORT || 3000;
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
require('dotenv').config(); // Load environment variables from .env file

// Construct MongoDB connection URI using environment variables
const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.hqacvhm.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

// Create a new MongoDB client with specific server API version and strict mode
const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
});

// Middleware setup
app.use(cors()); // Enable CORS for all routes
app.use(express.json()); // Parse incoming JSON requests

async function run() {
    try {
        // Connect to MongoDB cluster
        await client.connect();

        // Define collections from the database
        const plantsCollection = client.db('plantDB').collection('plants');
        const usersCollection = client.db('plantDB').collection('users');

        // === ROUTES BELOW THIS POINT ===

        app.get('/plants', async (req, res) => {
            const cursor = plantsCollection.find();
            const result = await cursor.toArray();
            res.send(result);
        });

        app.get('/plants/:id', async (req, res) => {
            const id = req.params.id;
            const query = { _id: new ObjectId(id) };
            const result = await plantsCollection.findOne(query);
            res.send(result);
        });

        app.post('/plants', async (req, res) => {
            const newPlant = req.body;
            const result = await plantsCollection.insertOne(newPlant);
            res.send(result);
        });

        app.put('/plants/:id', async (req, res) => {
            const id = req.params.id;
            const filter = { _id: new ObjectId(id) };
            const option = { upsert: true };
            const updatedPlant = req.body;
            const updateDoc = {
                $set: updatedPlant
            };
            const result = await plantsCollection.updateOne(filter, updateDoc, option);
            res.send(result);
        });

        app.post('/users', async (req, res) => {
            const { email, displayName, photoURL, lastSignInTime } = req.body;

            if (!email) {
                return res.status(400).send({ error: "Email is required" });
            }

            const filter = { email };
            const options = { upsert: true };
            const updateDoc = {
                $set: {
                    displayName,
                    photoURL,
                    lastSignInTime
                }
            };

            try {
                const result = await usersCollection.updateOne(filter, updateDoc, options);
                if (result.upsertedCount > 0) {
                    res.send({ message: "New user added", result });
                } else {
                    res.send({ message: "User info updated", result });
                }
            } catch (error) {
                console.error("Error adding/updating user:", error);
                res.status(500).send({ error: "Failed to add or update user" });
            }
        });


        app.post('/users', async (req, res) => {
            const newUser = req.body;
            try {
                const result = await usersCollection.insertOne(newUser);
                res.send(result);
            } catch (error) {
                console.error("Error inserting user:", error);
                res.status(500).send({ error: "Failed to add user" });
            }
        });


        app.delete('/users/:uid', async (req, res) => {
            try {
                const uid = req.params.uid;
                const result = await usersCollection.deleteOne({ uid: uid });

                if (result.deletedCount === 0) {
                    return res.status(404).send({ message: 'User not found' });
                }

                res.send({ message: 'User deleted successfully', result });
            } catch (error) {
                console.error('Error deleting user:', error);
                res.status(500).send({ error: 'Internal Server Error' });
            }
        });

        app.patch('/users', async (req, res) => {
            const { email, lastSignInTime } = req.body;
            const filter = { email: email };
            const updatedDoc = {
                $set: {
                    lastSignInTime: lastSignInTime
                }
            };
            const result = await usersCollection.updateOne(filter, updatedDoc);
            res.send(result);
        });

        await client.db("admin").command({ ping: 1 });
        console.log("Pinged your deployment. Successfully connected to MongoDB!");
    } catch (error) {
        console.error("Error in run():", error);
    }
}
run().catch(console.dir);

app.get('/', (req, res) => {
    res.send('plant server is getting hotter.');
});

app.listen(port, () => {
    console.log(`plant server is running on port ${port}`);
});
