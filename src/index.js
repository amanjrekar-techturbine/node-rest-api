require("dotenv").config();
let express = require("express");
let userRoute = require("./routes/user.route");
let cookieParser = require("cookie-parser");

let app = express();

app.use(cookieParser());
app.use(express.json());    

// User Routes
app.use("/api/users/", userRoute);

app.listen(process.env.SERVER_PORT, ()=>{
    console.log("Server Started");
})
