import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;
export const TMDB_IMG = "https://image.tmdb.org/t/p";

export const api = axios.create({
  baseURL: API,
  withCredentials: true,
});

export const posterUrl = (path, size = "w500") =>
  path ? `${TMDB_IMG}/${size}${path}` : null;

export const backdropUrl = (path, size = "w1280") =>
  path ? `${TMDB_IMG}/${size}${path}` : null;
