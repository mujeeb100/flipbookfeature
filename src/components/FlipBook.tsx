"use client";

import { useEffect, useState, useRef, useMemo } from "react";
import HTMLFlipBook from "react-pageflip";
import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import type { PDFDocumentProxy } from "pdfjs-dist/types/src/display/api";
import {
  FaChevronLeft,
  FaChevronRight,
  FaExpand,
  FaSearchPlus,
  FaSearchMinus,
} from "react-icons/fa";

import "pdfjs-dist/build/pdf.worker.entry";

interface FlipBookProps {
  file: File | null;
}

export default function FlipBook({ file }: FlipBookProps) {
  const [pages, setPages] = useState<string[]>([]);
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [scale] = useState(1.5);
  const [zoom, setZoom] = useState(1);

  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });

  const bookRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const flipSoundRef = useRef<HTMLAudioElement>(null);

  const flipbookPages = useMemo(() => {
    return pages.slice(0, 30).map((src, idx) => (
      <div key={idx} className="page bg-white flex items-center justify-center">
        <img
          src={src}
          alt={`Page ${idx + 1}`}
          style={{ width: "100%", height: "100%", objectFit: "contain" }}
        />
      </div>
    ));
  }, [pages]);

  useEffect(() => {
    if (!file) {
      setLoading(false);
      return;
    }

    const loadPdf = async () => {
      setLoading(true);
      const url = URL.createObjectURL(file);
      try {
        GlobalWorkerOptions.workerSrc =
          `//cdnjs.cloudflare.com/ajax/libs/pdf.js/4.3.136/pdf.worker.min.js`;

        const doc: PDFDocumentProxy = await getDocument(url).promise;
        const totalPages = doc.numPages;

        const imgs: string[] = [];
        for (let i = 1; i <= totalPages; i++) {
          if (imgs.length >= 30) break;

          const page = await doc.getPage(i);
          const viewport = page.getViewport({ scale });
          const canvas = document.createElement("canvas");
          const ctx = canvas.getContext("2d")!;
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          await page.render({ canvasContext: ctx, viewport }).promise;
          const dataUrl = canvas.toDataURL();

          const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          let isBlank = true;
          for (let j = 0; j < imgData.data.length; j += 50 * 4) {
            if (
              imgData.data[j] !== 255 ||
              imgData.data[j + 1] !== 255 ||
              imgData.data[j + 2] !== 255
            ) {
              isBlank = false;
              break;
            }
          }

          if (!isBlank) {
            imgs.push(dataUrl);
          }
        }

        setPages(imgs);
        setNumPages(Math.min(imgs.length, 30));
      } catch (error) {
        console.error("Error loading PDF:", error);
        setPages([]);
      } finally {
        setLoading(false);
      }
    };

    loadPdf();
  }, [file, scale]);

  const onFlip = (e: any) => {
    const pageIndex = e.data;
    setCurrentPage(pageIndex + 1);

    if (flipSoundRef.current) {
      flipSoundRef.current.currentTime = 0;
      flipSoundRef.current.play();
    }
  };

  const handlePrev = () => bookRef.current?.pageFlip()?.flipPrev();
  const handleNext = () => bookRef.current?.pageFlip()?.flipNext();

  const handleZoomIn = () => setZoom((z) => Math.min(z + 0.1, 3));
  const handleZoomOut = () => setZoom((z) => Math.max(0.5, z - 0.1));

  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey) {
      e.preventDefault();
      if (e.deltaY < 0) handleZoomIn();
      else handleZoomOut();
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (zoom <= 1) return;
    setDragging(true);
    dragStart.current = { x: e.clientX - position.x, y: e.clientY - position.y };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (dragging) {
      setPosition({
        x: e.clientX - dragStart.current.x,
        y: e.clientY - dragStart.current.y,
      });
    }
  };

  const handleMouseUp = () => {
    setDragging(false);
  };

  if (!file) return <p className="text-center">Please upload a PDF to view</p>;
  if (loading) return <p className="text-center">Loading flipbook...</p>;

  const displayPageNumber = () => {
    if (currentPage === 1) return `1 / ${numPages}`;
    if (currentPage === numPages) return `${numPages} / ${numPages}`;

    // For double pages in middle
    const nextPage = currentPage + 1 <= numPages ? currentPage + 1 : currentPage;
    return `${currentPage}-${nextPage} / ${numPages}`;
  };

  return (
    <div className="flex flex-col w-full h-screen bg-gray-100">
      {/* Zoom + Drag container */}
      <div
        ref={containerRef}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        className={`flex-1 flex items-center justify-center w-full bg-amber-700 ${
          dragging ? "cursor-grabbing" : zoom > 1 ? "cursor-grab" : "cursor-auto"
        }`}
        style={{ overflow: "hidden" }}
      >
        <div
          style={{
            transform: `translate(${position.x}px, ${position.y}px) scale(${zoom})`,
            transformOrigin: "center center",
            transition: dragging ? "none" : "transform 0.2s ease",
            pointerEvents: zoom > 1 ? "none" : "auto",
          }}
        >
          <HTMLFlipBook
            width={500}
            height={700}
            size="fixed"
            minWidth={315}
            maxWidth={1000}
            minHeight={400}
            maxHeight={700}
            drawShadow={true}
            showCover={true}
            mobileScrollSupport={false}
            usePortrait={false}
            onFlip={onFlip}
            ref={bookRef}
            className="flipbook no-gap"
            flipOnTouch={zoom <= 1}
            flipOnClick={zoom <= 1}
            startZIndex={0}
            useMouseEvents={zoom <= 1}
            flipCorner="center"
            duration={600}
          >
            {flipbookPages}
          </HTMLFlipBook>

          {/* Audio element */}
          <audio ref={flipSoundRef} src="/flip.mp3" preload="auto" />
        </div>
      </div>

      {/* Fixed footer */}
      <div className="flex items-center justify-center w-full bg-gray-700 text-white p-2 space-x-4">
        <div className="flex items-center space-x-2">
          <button onClick={handleZoomIn} className="p-2 rounded hover:bg-gray-600">
            <FaSearchPlus />
          </button>
          <span className="text-xs">{(zoom * 100).toFixed(0)}%</span>
          <button onClick={handleZoomOut} className="p-2 rounded hover:bg-gray-600">
            <FaSearchMinus />
          </button>
        </div>
        <div className="flex items-center space-x-2">
          <button onClick={handlePrev} className="p-2 rounded hover:bg-gray-600">
            <FaChevronLeft />
          </button>
          <span className="text-sm font-medium">{displayPageNumber()}</span>
          <button onClick={handleNext} className="p-2 rounded hover:bg-gray-600">
            <FaChevronRight />
          </button>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => {
              if (containerRef.current) {
                if (document.fullscreenElement) {
                  document.exitFullscreen();
                } else {
                  containerRef.current.requestFullscreen();
                }
              }
            }}
            className="p-2 rounded hover:bg-gray-600"
          >
            <FaExpand />
          </button>
        </div>
        <button
          onClick={() => {
            setZoom(1);
            setPosition({ x: 0, y: 0 });
          }}
          className="text-xs bg-gray-600 hover:bg-gray-500 px-2 py-1 rounded"
        >
          Reset Zoom
        </button>
      </div>
    </div>
  );
}
