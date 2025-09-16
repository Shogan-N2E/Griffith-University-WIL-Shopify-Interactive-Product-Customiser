import {
  Undo2, 
  Redo2, 
  RotateCcw, 
  ZoomIn, 
  ZoomOut, 
  Trash, 
  BringToFront, 
  SendToBack, 
  FlipHorizontal, 
  FlipVertical,  
  Copy, 
} from "lucide-react";

export default function Toolbar(){

    return(
        <div className="z-10 bg-white border-b border-gray-200 px-4 py-0.5 flex items-center min-h-0 w-full" style={{height: 40}}>
            <div className="flex w-full items-center justify-between gap-4">
                <div className="w-3 flex-shrink-0" />
                
                {/* Toolbar Icons Groups */}
                <div className="flex flex-col items-center gap-0">
                <div className="flex items-center gap-4">
                    {/* Revert */}
                    <div className="relative flex flex-col items-center group">
                    <div className="flex items-center justify-center rounded-full transition-all duration-150 hover:bg-purple-50 hover:scale-105">
                        <RotateCcw className="w-7 h-7 text-gray-700 hover:text-purple-600 cursor-pointer" />
                    </div>
                    <span className="absolute left-1/2 top-full mt-2.5 -translate-x-1/2 text-sm bg-white text-black rounded-xl px-3 py-1.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-lg border border-gray-200 font-bold">Revert</span>
                    </div>
                </div>
                </div>
                
                <div className="h-6 w-px bg-gray-300 mx-2" />
                {/* Undo / Redo */}
                <div className="flex items-center gap-4">
                <div className="relative flex flex-col items-center group">
                    <div className="flex items-center justify-center rounded-full transition-all duration-150 hover:bg-purple-50 hover:scale-105">
                    <Undo2 className="w-7 h-7 text-gray-700 hover:text-purple-600 cursor-pointer" />
                    </div>
                    <span className="absolute left-1/2 top-full mt-2.5 -translate-x-1/2 text-sm bg-white text-black rounded-xl px-3 py-1.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-lg border border-gray-200 font-bold">Undo</span>
                </div>
                <div className="relative flex flex-col items-center group">
                    <div className="flex items-center justify-center rounded-full transition-all duration-150 hover:bg-purple-50 hover:scale-105">
                    <Redo2 className="w-7 h-7 text-gray-700 hover:text-purple-600 cursor-pointer" />
                    </div>
                    <span className="absolute left-1/2 top-full mt-2.5 -translate-x-1/2 text-sm bg-white text-black rounded-xl px-3 py-1.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-lg border border-gray-200 font-bold">Redo</span>
                </div>
                </div>
                
                <div className="h-6 w-px bg-gray-300 mx-2" />

                {/* Zoom in / Zoom out */}
                <div className="flex items-center gap-4">
                <div className="relative flex flex-col items-center group">
                    <div className="flex items-center justify-center rounded-full transition-all duration-150 hover:bg-purple-50 hover:scale-105">
                    <ZoomIn className="w-7 h-7 text-gray-700 hover:text-purple-600 cursor-pointer" />
                    </div>
                    <span className="absolute left-1/2 top-full mt-2.5 -translate-x-1/2 text-sm bg-white text-black rounded-xl px-3 py-1.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-lg border border-gray-200 font-bold">Zoom In</span>
                </div>
                <div className="relative flex flex-col items-center group">
                    <div className="flex items-center justify-center rounded-full transition-all duration-150 hover:bg-purple-50 hover:scale-105">
                    <ZoomOut className="w-7 h-7 text-gray-700 hover:text-purple-600 cursor-pointer" />
                    </div>
                    <span className="absolute left-1/2 top-full mt-2.5 -translate-x-1/2 text-sm bg-white text-black rounded-xl px-3 py-1.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-lg border border-gray-200 font-bold">Zoom Out</span>
                </div>
                </div>
                
                <div className="h-6 w-px bg-gray-300 mx-2" />

                {/* Delete */}
                <div className="flex items-center gap-4">
                <div className="relative flex flex-col items-center group">
                    <div className="flex items-center justify-center rounded-full transition-all duration-150 hover:bg-purple-50 hover:scale-105">
                    <Trash className="w-7 h-7 text-gray-700 hover:text-purple-600 cursor-pointer" />
                    </div>
                    <span className="absolute left-1/2 top-full mt-2.5 -translate-x-1/2 text-sm bg-white text-black rounded-xl px-3 py-1.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-lg border border-gray-200 font-bold">Delete</span>
                </div>
                </div>
                
                <div className="h-6 w-px bg-gray-300 mx-2" />

                {/* Layer Forwards / Layer Back */}
                <div className="flex items-center gap-4">
                <div className="relative flex flex-col items-center group">
                    <div className="flex items-center justify-center rounded-full transition-all duration-150 hover:bg-purple-50 hover:scale-105">
                    <BringToFront className="w-7 h-7 text-gray-700 hover:text-purple-600 cursor-pointer" />
                    </div>
                    <span className="absolute left-1/2 top-full mt-2.5 -translate-x-1/2 text-sm bg-white text-black rounded-xl px-3 py-1.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-lg border border-gray-200 font-bold">Forward</span>
                </div>
                <div className="relative flex flex-col items-center group">
                    <div className="flex items-center justify-center rounded-full transition-all duration-150 hover:bg-purple-50 hover:scale-105">
                    <SendToBack className="w-7 h-7 text-gray-700 hover:text-purple-600 cursor-pointer" />
                    </div>
                    <span className="absolute left-1/2 top-full mt-2.5 -translate-x-1/2 text-sm bg-white text-black rounded-xl px-3 py-1.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-lg border border-gray-200 font-bold">Backward</span>
                </div>
                </div>
                
                <div className="h-6 w-px bg-gray-300 mx-2" />

                {/* Flip Horizontal / Flip Vertical / Duplicate Layer */}
                <div className="flex items-center gap-4">
                <div className="relative flex flex-col items-center group">
                    <div className="flex items-center justify-center rounded-full transition-all duration-150 hover:bg-purple-50 hover:scale-105">
                    <FlipHorizontal className="w-7 h-7 text-gray-700 hover:text-purple-600 cursor-pointer" />
                    </div>
                    <span className="absolute left-1/2 top-full mt-2.5 -translate-x-1/2 text-sm bg-white text-black rounded-xl px-3 py-1.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-lg border border-gray-200 font-bold">Horizontal Flip</span>
                </div>
                <div className="relative flex flex-col items-center group">
                    <div className="flex items-center justify-center rounded-full transition-all duration-150 hover:bg-purple-50 hover:scale-105">
                    <FlipVertical className="w-7 h-7 text-gray-700 hover:text-purple-600 cursor-pointer" />
                    </div>
                    <span className="absolute left-1/2 top-full mt-2.5 -translate-x-1/2 text-sm bg-white text-black rounded-xl px-3 py-1.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-lg border border-gray-200 font-bold">Vertical Flip</span>
                </div>
                <div className="relative flex flex-col items-center group">
                    <div className="flex items-center justify-center rounded-full transition-all duration-150 hover:bg-purple-50 hover:scale-105">
                    <Copy className="w-7 h-7 text-gray-700 hover:text-purple-600 cursor-pointer" />
                    </div>
                    <span className="absolute left-1/2 top-full mt-2.5 -translate-x-1/2 text-sm bg-white text-black rounded-xl px-3 py-1.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-lg border border-gray-200 font-bold">Duplicate</span>
                </div>
                </div>
                
                <div className="w-3 flex-shrink-0" />
            </div>
        </div>
    )
}