require("dotenv").config()
let bcrypt = require("bcrypt");
let crypto = require("crypto");
let jwt = require("jsonwebtoken");
let pool = require("../config/postgres");

let generateSecretKey = () => {
    const secretKey = crypto.randomBytes(32).toString('hex');
    return secretKey;
}

let hashPassword = async (password) => {
    let hashedPassword = await bcrypt.hash(password, 10);
    return hashedPassword;
}

let comparePassword = async (password, hashedPassword) => {
    let isPasswordValid = await bcrypt.compare(password, hashedPassword);
    return isPasswordValid;
}

let createSession = async (userId, reqInfo) => {

    let query = "INSERT INTO sessions(user_id, user_agent, ip) VALUES($1, $2, $3) RETURNING *";

    try {

        let sessionInfo = await pool.query(query, [userId, reqInfo.userAgent, reqInfo.ip]);

        return sessionInfo.rows[0].id;

    } catch (error) {
        console.log(error);
        return res.status(500).json({ "msg": error.message });
    }
}

let createAccessToken = (payload) => {
    return jwt.sign(payload, process.env.SECRET_KEY, { expiresIn: "15m" })
}

let createRefreshToken = (payload) => {
    return jwt.sign(payload, process.env.SECRET_KEY, { expiresIn: "21d" })
}

let verifyJwt = (token) => {
    return jwt.verify(token, process.env.SECRET_KEY);
}

let getSessionByIdFromDB = async (sessionId) => {
    try {
        let sessionInfo = await pool.query("SELECT * FROM sessions WHERE id=$1", [sessionId]);

        if (sessionInfo.rowCount == 0) {
            throw new Error("No session found in DB");
        }

        return sessionInfo.rows[0];
    } catch (error) {
        console.log(error);
        throw error;
    }
}

let getUserByIdFromDB = async (userId) => {
    try {
        let userInfo = await pool.query("SELECT * FROM users WHERE id=$1", [userId]);

        if (userInfo.rowCount == 0) {
            throw new Error("No User found in DB");
        }

        return userInfo.rows[0];
    } catch (error) {
        console.log(error);
        throw error;
    }
}

let refreshingToken = async (refreshToken) => {
    try {
        let decodedToken = verifyJwt(refreshToken);

        console.log("decodedToken")

        let session = await getSessionByIdFromDB(decodedToken.sessionId);

        if (!session || !session.valid) {
            throw new Error("Invalid Session")
        }

        let user = await getUserByIdFromDB(session.user_id);

        if (!user) {
            throw new Error("Invalid User")
        }

        let userInfo = {
            id: user.id,
            name: user.name,
            email: user.email,
            sessionId : session.id
        }

        

        // Create Access Token
        let newAccessToken = createAccessToken(userInfo)

        // Create Refresh Token
        let newRefreshToken = createRefreshToken({ sessionId : session.id });

        return {
            newAccessToken,
            newRefreshToken,
            userInfo
        }

    } catch (error) {
        console.log(error);
        throw error;
    }

}

let clearUserSession = async (sessionId) => {
    try {
        let sessionInfo = await pool.query("DELETE FROM sessions WHERE id=$1", [sessionId]);

        if (sessionInfo.rowCount == 0) {
            throw new Error("No session found in DB");
        }

        return sessionInfo.rowCount;
    } catch (error) {
        console.log(error);
        throw error;
    }
}

let sessionExists = async (sessionId) => {
    try {

        let sessionInfo = await pool.query("SELECT * FROM sessions WHERE id=$1", [sessionId]);

        if (sessionInfo.rowCount == 0) {
            return false
        }

        return true;

    } catch (error) {
        console.log(error);
        throw error;
    }
}

module.exports = {
    hashPassword,
    comparePassword,
    createSession,
    createAccessToken,
    createRefreshToken,
    verifyJwt,
    refreshingToken,
    clearUserSession,
    sessionExists
}