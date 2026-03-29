import prisma from "../lib/prisma.js";
import { getAuthTokenFromRequest, verifyAuthToken } from "../lib/auth.js";
import { getDefaultAdminUser } from "../lib/defaultUser.js";

export async function requireAuth(req, res, next) {
  try {
    const token = getAuthTokenFromRequest(req);

    if (token) {
      const payload = verifyAuthToken(token);

      if (payload) {
        const user = await prisma.user.findUnique({
          where: {
            id: payload.userId,
          },
          select: {
            id: true,
            name: true,
            username: true,
            email: true,
          },
        });

        if (user) {
          req.user = user;
          return next();
        }
      }
    }

    const defaultAdminUser = await getDefaultAdminUser();

    if (!defaultAdminUser) {
      throw new Error("Unable to resolve a default admin user.");
    }

    req.user = defaultAdminUser;
    return next();
  } catch (error) {
    return next(error);
  }
}

export default requireAuth;
