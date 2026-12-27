import dotenv from "dotenv";
import connectDB from "./db/mongo.js"
import {app} from './app.js'

dotenv.config({
    path: "./.env"
})
const port = Number(process.env.PORT) || 8000;

connectDB()
  .then(
    () => {
      const server = app.listen(port, () => {
        console.log(`Server is running at port ${port}`);
      });
      server.on("error", (error) => {
        console.error('Server ERROR: ', error);
        throw error;
      });
    }
  )
  .catch((err) => {
    console.log('MONGO DB CONNECTION FAILED', err);
  })
