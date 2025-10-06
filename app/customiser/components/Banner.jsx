//Display Flair Logo
export default function FlairBanner(){

    return(
    <header className="bg-white border-b border-gray-200 shadow-sm flex-shrink-0">
          <div className="flex items-center py-0.5 pr-4" style={{ minHeight: 48 }}>
            <div className="w-40 flex flex-col items-center justify-center h-14">
              <div className="flex-1 flex items-center justify-center">
                <div className="bg-purple-500 rounded-2xl ml-7 px-6 py-1.5 shadow-lg hover:scale-105 transition-transform duration-200 cursor-pointer">
                  <div className="flex items-center justify-center space-x-5">
                    <div className="text-white font-black text-xl tracking-wide">
                      FLAIR
                    </div>
                    <div className="text-white text-lg">✨</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </header>
    )
}