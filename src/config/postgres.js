require("dotenv").config();
let { Pool } = require("pg");

let pool = new Pool({
    host : process.env.DB_HOST,
    user : process.env.DB_USER,
    password : process.env.DB_PASSWORD,
    port : process.env.DB_PORT,
    database : process.env.DB_NAME
})

pool
    .connect()
    .then((client)=>{
        console.log("Postgres connection established");
        client.release();
    })
    .catch((err)=>{
        console.log(err);
    })

module.exports = pool;