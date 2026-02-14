
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { AppMode, GridCell, SaveData } from './types';
import { GRID_SIZE, DEFAULT_WORDS, REFERENCE_ANSWER_URL } from './constants';

const App: React.FC = () => {
  const [mode, setMode] = useState<AppMode>(AppMode.COLOR_FILL);
  const [cells, setCells] = useState<GridCell[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editingCellIndex, setEditingCellIndex] = useState<number | null>(null);
  
  const colorInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const activeCellIndexRef = useRef<number | null>(null);

  // Initialize cells
  useEffect(() => {
    const initialCells: GridCell[] = Array.from({ length: GRID_SIZE * GRID_SIZE }, (_, i) => ({
      x: i % GRID_SIZE,
      y: Math.floor(i / GRID_SIZE),
      word: mode === AppMode.COLOR_FILL ? DEFAULT_WORDS[i] : '',
      color: '#ffffff'
    }));
    setCells(initialCells);
  }, [mode]);

  const handleCellClick = (index: number) => {
    if (mode === AppMode.COLOR_FILL) {
      activeCellIndexRef.current = index;
      colorInputRef.current?.click();
    }
  };

  const handleCellDoubleClick = (index: number) => {
    if (mode === AppMode.CONVERT_VOCAB) {
      setEditingCellIndex(index);
      // Set cell to white when editing in mode 2
      const updatedCells = [...cells];
      updatedCells[index].color = '#ffffff';
      setCells(updatedCells);
    }
  };

  const handleColorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const index = activeCellIndexRef.current;
    if (index !== null) {
      const newColor = e.target.value;
      const updatedCells = [...cells];
      updatedCells[index].color = newColor;
      setCells(updatedCells);
    }
  };

  const handleWordUpdate = (index: number, word: string) => {
    const updatedCells = [...cells];
    updatedCells[index].word = word;
    setCells(updatedCells);
    setEditingCellIndex(null);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = GRID_SIZE;
        canvas.height = GRID_SIZE;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Draw image to 15x15 canvas
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(img, 0, 0, GRID_SIZE, GRID_SIZE);

        const imageData = ctx.getImageData(0, 0, GRID_SIZE, GRID_SIZE);
        const newCells = [...cells];

        for (let i = 0; i < imageData.data.length; i += 4) {
          const r = imageData.data[i];
          const g = imageData.data[i + 1];
          const b = imageData.data[i + 2];
          const hex = `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
          const cellIndex = i / 4;
          if (newCells[cellIndex]) {
            newCells[cellIndex].color = hex;
          }
        }
        setCells(newCells);
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const isAllFilled = () => {
    return cells.every(c => c.color !== '#ffffff');
  };

  const handleDone = () => {
    setShowModal(true);
  };

  const handleSaveJson = () => {
    const data: SaveData = {
      rows: GRID_SIZE,
      cols: GRID_SIZE,
      cells: cells
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'copy-originality-grid.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  const exportAsPng = () => {
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = 600;
    exportCanvas.height = 600;
    const ctx = exportCanvas.getContext('2d');
    if (!ctx) return;

    const cellSize = 600 / GRID_SIZE;

    cells.forEach((cell, i) => {
      const x = (i % GRID_SIZE) * cellSize;
      const y = Math.floor(i / GRID_SIZE) * cellSize;
      
      // Fill bg
      ctx.fillStyle = cell.color;
      ctx.fillRect(x, y, cellSize, cellSize);
      
      // Border
      ctx.strokeStyle = '#9ca3af';
      ctx.strokeRect(x, y, cellSize, cellSize);
      
      // Text
      ctx.fillStyle = '#000';
      ctx.font = '8px Inter';
      ctx.textAlign = 'center';
      ctx.fillText(cell.word, x + cellSize / 2, y + cellSize / 2 + 3);
    });

    const link = document.createElement('a');
    link.download = 'copy-originality-grid.png';
    link.href = exportCanvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="min-h-screen flex bg-[#f7f7f7] text-[#1a1a1a]">
      {/* Hidden inputs */}
      <input 
        type="color" 
        ref={colorInputRef} 
        onChange={handleColorChange} 
        className="hidden" 
      />
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileUpload} 
        accept="image/*" 
        className="hidden" 
      />

      {/* Left Column: Sidebar (30%) */}
      <div className="w-[30%] p-16 flex flex-col fixed left-0 top-0 h-full overflow-y-auto no-scrollbar">
        <h1 className="text-[80px] font-medium mb-12" style={{ lineHeight: '0.9' }}>
          CopY<br />&<br />OrIgInality
        </h1>

        <div className="space-y-12 text-[20px] leading-relaxed text-[#444]">
          {mode === AppMode.COLOR_FILL ? (
            <>
              <p>Play a game</p>
              <p>Each block is one pixel. Words = My feeling toward color of that pixel.</p>
              <p>Click a block and color it based on the feeling the word evokes.</p>
            </>
          ) : (
            <>
              <p>Step 1: Upload an image.</p>
              <p>Step 2: Double-click a block. Write down a noun that captures the feeling of the color.</p>
              <p>Step 3: Save your work. Your contribution will become a source of inspiration for the next visitor.</p>
            </>
          )}
        </div>
      </div>

      {/* Center Column: Grid Area */}
      <div className="flex-1 ml-[30%] p-16 flex flex-col items-center">
        {/* Tabs */}
        <div className="bg-[#e5e7eb] p-1 rounded-full flex mb-4">
          <button
            onClick={() => setMode(AppMode.COLOR_FILL)}
            className={`px-8 py-2 rounded-full text-xs font-semibold transition-all ${
              mode === AppMode.COLOR_FILL ? 'bg-white shadow-sm text-black' : 'text-gray-500'
            }`}
          >
            MODE 1: COLOR FILL
          </button>
          <button
            onClick={() => setMode(AppMode.CONVERT_VOCAB)}
            className={`px-8 py-2 rounded-full text-xs font-semibold transition-all ${
              mode === AppMode.CONVERT_VOCAB ? 'bg-white shadow-sm text-black' : 'text-gray-500'
            }`}
          >
            MODE 2: CONVERT + VOCABULARY
          </button>
        </div>

        {/* Subtitle */}
        <div className="text-[10px] text-gray-500 tracking-wider mb-6 flex items-center gap-4">
           {mode === AppMode.CONVERT_VOCAB && (
             <button 
                onClick={() => fileInputRef.current?.click()}
                className="bg-white px-2 py-1 rounded border border-gray-300 hover:bg-gray-50"
             >
               Choose File
             </button>
           )}
           <span>
             {mode === AppMode.COLOR_FILL 
              ? "CLICK CELLS TO FILL COLOR (TEMPLATE TEXT PRESERVED)" 
              : "DOUBLE-CLICK CELLS TO EDIT VOCABULARY"}
           </span>
        </div>

        {/* Grid Container */}
        <div className="grid-container shadow-sm">
          {cells.map((cell, i) => (
            <div
              key={i}
              className="grid-cell"
              style={{ backgroundColor: cell.color }}
              onClick={() => handleCellClick(i)}
              onDoubleClick={() => handleCellDoubleClick(i)}
            >
              {editingCellIndex === i ? (
                <input
                  autoFocus
                  className="w-full text-center outline-none bg-transparent"
                  defaultValue={cell.word}
                  onBlur={(e) => handleWordUpdate(i, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleWordUpdate(i, e.currentTarget.value);
                  }}
                />
              ) : (
                cell.word
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Right Column: Persistent Action Button */}
      <div className="fixed bottom-16 right-16 flex items-center gap-6">
        {mode === AppMode.COLOR_FILL ? (
          <div className="flex items-center gap-4">
            <button
              disabled={!isAllFilled()}
              onClick={handleDone}
              className={`gradient-btn text-white px-10 py-4 rounded-full text-lg font-medium shadow-lg transition-opacity ${
                isAllFilled() ? 'opacity-100 cursor-pointer' : 'opacity-30 cursor-not-allowed'
              }`}
            >
              I'm done
            </button>
            <span className="text-sm text-gray-500 w-32 leading-tight">
              Click to save work & you will see my answer
            </span>
          </div>
        ) : (
          <button
            onClick={handleSaveJson}
            className="gradient-btn text-white px-10 py-4 rounded-full text-lg font-medium shadow-lg flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
            </svg>
            Save !
          </button>
        )}
      </div>

      {/* Modal Overlay */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-8">
          <div className="bg-white rounded-lg p-12 max-w-6xl w-full flex flex-col items-center">
            <div className="flex gap-12 mb-12">
              <div className="flex flex-col items-center gap-4">
                <span className="text-sm font-semibold uppercase tracking-widest text-gray-400">Your Work</span>
                <div id="user-preview" className="w-[450px] h-[450px] border border-gray-300 grid grid-cols-15 grid-rows-15 overflow-hidden">
                   {cells.map((c, i) => (
                     <div key={i} style={{backgroundColor: c.color}} className="border-[0.5px] border-gray-200"></div>
                   ))}
                </div>
              </div>
              <div className="flex flex-col items-center gap-4">
                <span className="text-sm font-semibold uppercase tracking-widest text-gray-400">Reference Answer</span>
                <img 
                  src={REFERENCE_ANSWER_URL} 
                  alt="Answer" 
                  className="w-[450px] h-[450px] border border-gray-300 object-cover" 
                />
              </div>
            </div>
            
            <div className="flex gap-4">
              <button
                onClick={() => setShowModal(false)}
                className="px-8 py-3 rounded-full border border-gray-300 text-gray-600 hover:bg-gray-50 font-medium"
              >
                Back to Edit
              </button>
              <button
                onClick={exportAsPng}
                className="gradient-btn px-12 py-3 rounded-full text-white font-medium shadow-lg"
              >
                Save as PNG
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
