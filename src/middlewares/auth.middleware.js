const { verify } = require("jsonwebtoken");
let { verifyJwt,
    refreshingToken,
    sessionExists
 } = require("../services/auth.service");

let authenticateUser = async (req, res, next) => {
    let accessToken = req.cookies.access_token;
    let refreshToken = req.cookies.refresh_token;

    req.user = null;

    if (!accessToken && !refreshToken) {
        return next();
    }



    if (accessToken) {
        try {
            let decodedToken = verifyJwt(accessToken);

            // Is session present in db
            let isSessionExists = await sessionExists(decodedToken.sessionId);

            if(!isSessionExists){
                return next()
            }

            req.user = decodedToken

            return next();
        } catch (error) {
            return next();
        }
    }

    if (refreshToken) {

        try {
            let { newAccessToken, newRefreshToken, userInfo } = await refreshingToken(refreshToken)

            

            req.user = userInfo;

            res.cookie('access_token', newAccessToken, {
                httpOnly: true,
                maxAge: 15 * 60 * 1000 // 15 minutes
            });

            res.cookie('refresh_token', newRefreshToken, {
                httpOnly: true,
                maxAge: 21 * 24 * 60 * 60 * 1000 // 21 days
            });

            return next();
        } catch (error) {
            console.log(error);
        }


    }



    return next()
}

module.exports = {
    authenticateUser
}