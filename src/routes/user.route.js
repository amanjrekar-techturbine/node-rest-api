let express = require("express");
let {authenticateUser} = require("../middlewares/auth.middleware");

let router = express.Router();

let {
    getAll,
    create,
    login,
    logout,
    deleteById
} = require("../controllers/user.controller");

// Login
router
    .post("/login", login);

// Logout
router
    .post("/logout", authenticateUser, logout);

router
    .route("/")
    .get(authenticateUser, getAll)
    .post(create)
    .delete(authenticateUser, deleteById)

module.exports = router;