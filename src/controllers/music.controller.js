const musicModel = require("../models/music.model");
const albumModel = require("../models/album.model");
const uploadFile  = require("../services/storage.service");
const jwt = require("jsonwebtoken");

async function createMusic(req, res) {
  try {
    const { title } = req.body;
    const file = req.file;
    if (!title || !file) {
      return res
        .status(400)
        .json({ message: "Title and music file are required"});
    }
    const uploadResult = await uploadFile(file.buffer.toString("base64"));
    const newMusic = await musicModel.create({
      uri: uploadResult.url,
      title,
      artist: req.user.id,
    });
    res
      .status(201)
      .json({ message: "Music created successfully", music: newMusic });
  } catch (error) {
    console.log("Error creating music:", error.message);
    res.status(500).json({ message: "Create music failed" });
  }
}

async function listenMusic(req, res){
  try{
    const music = await musicModel.find().populate("artist", "username email")
    if(!music){
      return res.status(404).json({message:"Music not found"})
    }
    res.status(200).json({message:"Music retrieved successfully", music})

  }catch(error){
    console.log("Error listening to music:", error.message);
    res.status(500).json({message:"Listen music failed"})
  }
}
async function listenAlbum(req, res){
  try{
    const album = await albumModel.find().skip(0).limit(10).select("title", "artist").populate("artist", "username email")
    if(!album){
      return res.status(404).json({message:"Album not found"})
    }
    res.status(200).json({message:"Album retrieved successfully", album})
  }catch(error){
    console.log("Error listening to album:", error.message);
    res.status(500).json({message:"Listen album failed"})
  }
}
async function getAlbumById(req, res){
  try{
    const {id} = req.params
    const album = await albumModel.findById(id).populate("musics").populate("artist", "username email")
    if(!album){
      return res.status(404).json({message:"Album not found"})
    }
    res.status(200).json({message:"Album retrieved successfully", album})

  }catch(error){
    console.log("Error retrieving album:", error.message);
    res.status(500).json({message:"Retrieve album failed"})
  }
}
async function createAlbum(req, res){
  try{
    const {title, musics} = req.body
    const newAlbum = await albumModel.create({
      title,
      musics,
      artist:req.user.id
    })
    res.status(201).json({message:"Album created successfully", album:newAlbum})

  }catch(error){
    console.log("Error creating album:", error.message);
    res.status(500).json({message:"Create album failed"})
  }
}
module.exports = {createMusic, listenMusic, listenAlbum, getAlbumById, createAlbum }