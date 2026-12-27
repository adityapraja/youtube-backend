import express, {
  type Express,
  type NextFunction,
  type Request,
  type Response,
} from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { ApiError } from './utils/ApiError.js';

const app: Express = express();

const allowedOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(",").map((origin) => origin.trim())
    : undefined;
//cors configuration
app.use(cors(
  {
    origin: allowedOrigins ?? true,
    credentials: true,
  })
)


//limiting lenght of json data coming
app.use(express.json({
  limit: '16kb',
}))
//configuring url parsing to encode
app.use(express.urlencoded({ extended: true, limit: '16kb' }))

//any static data like files or assets to configure to point to pubilc folder in my directory
app.use(express.static('public'))

app.use(cookieParser())


//routes import
import userRouter from './routes/user.routes.js'

//routes declaration
app.use("/api/v1/users", userRouter)

app.use(
  (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof ApiError){
      return res.status(err.statusCode).json({
        success: err.success,
        message: err.message,
        data: err.data,
        errors: err.errors,
      });
    }
    
    const message = 
      process.env.NODE_ENV === "production" 
        ? "Internal Server error"
        : err instanceof Error
        ? err.message
        : "Internal Server Error";
    
    return res.status(500).json({
      success:false,
      message,
      data: null,
      errors: [],
    });

    }
)

export {app}
