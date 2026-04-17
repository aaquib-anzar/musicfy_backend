const express = require("express");
const musicController = require("../controllers/music.controller")
const authMiddleware = require("../middlewares/auth.middleware")
const multer = require("multer")
const router = express.Router()

const upload = multer({storage:multer.memoryStorage()})
router.post("/create", authMiddleware.authArtist, upload.single("music"), musicController.createMusic)
router.get("/listen", authMiddleware.authUser, musicController.listenMusic)
router.get("/album/listen", authMiddleware.authUser, musicController.listenAlbum)
router.get("/album/:id", authMiddleware.authUser, musicController.getAlbumById)
router.post("/album/create", authMiddleware.authArtist, musicController.createAlbum)

module.exports = router