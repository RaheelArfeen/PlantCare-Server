const express = require("express");
const cors = require("cors");
const app = express();
const port = process.env.PORT || 3000;
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
require('dotenv').config()

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.hqacvhm.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

async function run() {
  try {
    await client.connect();

    const plantsCollection = client.db('plantDB').collection('plants ')

    app.get('/plants', async (req, res) => {
      const cursor = plantsCollection.find();
      const result = await cursor.toArray();
      res.send(result)
    })

    app.get('/plants/:id', async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) }
      const result = await plantsCollection.findOne(query)
      res.send(result)
    })

    app.post('/plants', async (req, res) => {
      const newplant = req.body;
      const result = await plantsCollection.insertOne(newplant);
      res.send(result)
    })

    app.put('/plants/:id', async(req, res) => {
      const id = req.params.id;
      const filter = {_id: new ObjectId(id)}
      const option = {upsert: true}
      const updatedplant = req.body
      const updateDoc = {
        $set: updatedplant
      }
      const result = await plantsCollection.updateOne(filter, updateDoc, option)
      res.send(result)
    })

    app.delete('/plants/:id', async (req, res) => {
      const id = req.params.id
      const query = { _id: new ObjectId(id) }
      const result = await plantsCollection.deleteOne(query)
      res.send(result)
    })

    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {

  }
}
run().catch(console.dir);



app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.send('plant server is getting hotter.')
});

app.listen(port, () => {
  console.log(`plant server is running on port ${port}`);
})