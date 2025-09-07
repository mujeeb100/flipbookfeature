"use client";

import { useState } from "react";
import dynamic from "next/dynamic";

// Dynamically import FlipBook with SSR disabled
const FlipBook = dynamic(() => import("@/components/FlipBook"), {
  ssr: false,
});

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (file) {
      setSubmitted(true);
    }
  };

  return (
    <main className="flex flex-col items-center justify-center w-full h-screen bg-gray-100 overflow-hidden">
      {!submitted ? (
        <form
          onSubmit={handleSubmit}
          className="flex flex-col items-center space-y-4 bg-white p-8 rounded-lg shadow-md"
        >
          <input
            type="file"
            accept="application/pdf"
            onChange={handleFileChange}
            className="file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 border border-gray-300 rounded-lg p-2"
          />
          <button
            type="submit"
            disabled={!file}
            className="px-6 py-2 bg-blue-600 text-white rounded-full font-semibold shadow-md transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Upload & View
          </button>
        </form>
      ) : (
        <div className="w-full h-full flex items-center justify-center">
          <FlipBook file={file} />
        </div>
      )}
    </main>
  );
}
