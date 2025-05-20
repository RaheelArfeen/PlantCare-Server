const express = require("express");
const cors = require("cors");
const app = express();
const port = process.env.PORT || 3000;
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
require('dotenv').config();

// MongoDB connection string
const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.hqacvhm.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
});

// Middleware - place these before route definitions
app.use(cors());
app.use(express.json());

async function run() {
    try {
        await client.connect();

        // Fix: Removed trailing space in collection name
        const plantsCollection = client.db('plantDB').collection('plants');
        const usersCollection = client.db('plantDB').collection('users'); // New collection for users

        // Plants endpoints (existing)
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

        app.delete('/plants/:id', async (req, res) => {
            const id = req.params.id;
            const query = { _id: new ObjectId(id) };
            const result = await plantsCollection.deleteOne(query);
            res.send(result);
        });

        app.get('/users', async (req, res) => {
            const cursor = usersCollection.find();
            const result = await cursor.toArray();
            res.send(result);
        });

        app.post('/users', async (req, res) => {
            const userData = req.body;

            if (!userData.uid || !userData.email) {
                return res.status(400).send({ error: 'User must have uid and email' });
            }

            const existingUser = await usersCollection.findOne({ uid: userData.uid });

            if (existingUser) {
                const updateResult = await usersCollection.updateOne(
                    { uid: userData.uid },
                    { $set: userData }
                );
                return res.send({ message: 'User updated', updateResult });
            } else {
                const insertResult = await usersCollection.insertOne(userData);
                return res.send({ message: 'User created', insertResult });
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

        app.patch('/users', async(req, res) => {
            const {email, lastSignInTime} = req.body;
            const filter = {email: email}
            const updatedDoc = {
                $set: {
                    lastSignInTime: lastSignInTime
                }
            }
            const result = await usersCollection.updateOne(filter, updatedDoc)
            res.send(result)
        })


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
