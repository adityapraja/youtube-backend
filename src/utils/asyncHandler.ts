import type { NextFunction, Request, RequestHandler, Response } from "express"

type AsyncRequestHandler = (
  req: Request,
  res: Response,
  next: NextFunction
) => Promise<unknown> | unknown;

const asyncHandler = (requestHandler: AsyncRequestHandler): RequestHandler => {
  return (req, res, next) => {
    Promise.resolve(requestHandler(req,res,next)).catch((err) => next(err))
  }
}

export { asyncHandler }

// This is for understanding of what has been written below
// const asyncHandler = () => { }
// const asyncHandler = (fn) => { () => { } }
// const asyncHandler = (fn) => async () => {}
//
// try catch based async function handler
// const asyncHandler = (fn) => async (req,res,next) => {
//   try {
//     await fn(req,res,next)
//   } catch (error) {
//     res.status(error.code || 500).json({
//       success: false,
//       message: error.message,
//     })
//   }
// }
