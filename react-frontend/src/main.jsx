import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import './index.css'
import Home from './pages/Home'
import FileComplaint from './pages/FileComplaint'
import TrackStatus from './pages/TrackStatus'
import MyPortal from './pages/MyPortal'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/file-complaint" element={<FileComplaint />} />
        <Route path="/track-status" element={<TrackStatus />} />
        <Route path="/my-portal" element={<MyPortal />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>,
)
