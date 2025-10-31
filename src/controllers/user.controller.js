let pool = require("../config/postgres");
let { hashPassword,
    comparePassword,
    createSession,
    createAccessToken,
    createRefreshToken,
    clearUserSession
} = require("../services/auth.service");

let getAll = async (req, res) => {

    if (!req.user) {
        return res.status(400).json({ msg: "Please Login!" })
    }

    let query = "SELECT * FROM users"

    try {

        let users = await pool.query(query);

        if (users.rowCount == 0) {
            return res.status(200).json({ "msg": "No Users!" });
        }

        return res.status(200).json(users.rows);

    } catch (error) {
        console.log(error);
        return res.status(500).json({ "msg": error.message });
    }


}

let create = async (req, res) => {

    let { name, age, email, password } = req.body

    if (!name || !age || !email || !password) {
        return res.status(400).json({ "msg": "Please provide required details!" });
    }

    let query = "INSERT INTO users(name, age, email, password, created_at, updated_at) VALUES($1, $2, $3, $4, $5, $6) RETURNING *";

    let hashedPassword = await hashPassword(password)
    let currentDate = new Date()

    try {

        let user = await pool.query(query, [name, age, email, hashedPassword, currentDate, currentDate]);

        return res.status(201).json(user.rows[0]);

    } catch (error) {
        console.log(error);
        return res.status(500).json({ "msg": error.message });
    }


}

let login = async (req, res) => {

    let { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ "msg": "Please provide email and password!" });
    }

    try {

        let userInfo = await pool.query(`SELECT * FROM users WHERE email=$1`, [email]);

        if (userInfo.rowCount == 0) {
            return res.status(400).json({ "msg": "Invalid Email!" })
        }

        let user = userInfo.rows[0]

        let isPasswordValid = await comparePassword(password, user.password);   // comparePassword(plainPassword, hashedPassword)

        if (!isPasswordValid) {
            return res.status(400).json({ "msg": "Invalid Password!" })
        }

        // Create Session
        let sessionId = await createSession(user.id, {
            ip: req.ip,
            userAgent: req.headers["user-agent"]
        })

        // Create Access Token
        let accessToken = createAccessToken({
            id: user.id,
            name: user.name,
            email: user.email,
            sessionId
        })

        // Create Refresh Token
        let refreshToken = createRefreshToken({ sessionId });

        res.cookie('access_token', accessToken, {
            httpOnly: true,
            maxAge: 15 * 60 * 1000 // 15 minutes
        });

        res.cookie('refresh_token', refreshToken, {
            httpOnly: true,
            maxAge: 21 * 24 * 60 * 60 * 1000 // 21 days
        });

        return res.json({ access_token: accessToken, refresh_token: refreshToken });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ "msg": error.message });
    }

}

let logout = async (req, res) => {

    if (!req.user) {
        return res.status(400).json({ msg: "Please Login!" })
    }

    try {

        await clearUserSession(req.user.sessionId);

        res.clearCookie("access_token");
        res.clearCookie("refresh_token");
        return res.json({ msg: "Logged out successfully!" });

    } catch (error) {
        return res.status(500).json({ msg: error.message });
    }
}

let deleteById = async (req, res) => {

    if (!req.user) {
        return res.status(400).json({ msg: "Please Login!" })
    }

    let userId = req.user.id;

    try {

        let query = "DELETE FROM users WHERE id=$1 RETURNING *";

        let user = await pool.query(query, [userId]);

        if(user.rowCount == 0){
            return res.status(404).json({ msg : "User not found"});
        }

        res.clearCookie("access_token");
        res.clearCookie("refresh_token");

        return res.status(200).json({ msg: "User Deleted successfully!" });

    } catch (error) {
        return res.status(500).json({ msg: error.message });
    }
}

module.exports = {
    getAll,
    create,
    login,
    logout,
    deleteById
}