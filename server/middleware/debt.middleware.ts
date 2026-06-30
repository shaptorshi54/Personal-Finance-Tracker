
import jwt from 'jsonwebtoken';
import { Request, Response, NextFunction } from 'express'

interface AuthRequest extends Request {
    userId?: string;
    user?: {
        id: string
        // role: string
    }
}

export const authMiddleware = (req: AuthRequest, res: Response, next: NextFunction) => {
    try {

        const authHeader = req.headers.authorization;

        if (!authHeader) {
            return res.status(401).json({ message: "no token provided" })
        }
        const token = authHeader.split(" ")[1];
        if (!token) {
            return res.status(401).json({ message: "Token missing" })
        }
        const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY as string) as { userId: string}

        req.userId = decoded.userId;
        req.user = {
            id: decoded.userId,
            // role: decoded.role
        }
        next();
    } catch (error) {
        console.log(`JWT Error ${error}`)
        return res.status(401).json({ message: "invalid token" })
    }
}

// export const roleMiddleware = (...allowedRoles: string[]) => {
//     return (req: AuthRequest, res: Response, next: NextFunction) => {
//         if (!req.user) {
//             return res.status(401).json({ message: `Not Authenticated` })
//         }
//         if (!allowedRoles.includes(req.user.role)) {
//             return res.status(403).json({ message: `Access Denied` })
//         }
//     }
// }