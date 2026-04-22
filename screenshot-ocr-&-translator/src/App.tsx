/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Upload, 
  Image as ImageIcon, 
  Languages, 
  Copy, 
  Check, 
  Loader2, 
  Trash2,
  FileText,
  ArrowRight
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";
import { processScreenshot, OCRResult } from "@/lib/gemini";

export default function App() {
  const [image, setImage] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<OCRResult | null>(null);
  const [copied, setCopied] = useState<"original" | "translated" | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const processFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error("Per favore carica un'immagine valida.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = e.target?.result as string;
      setImage(base64);
      setMimeType(file.type);
      setResult(null);
    };
    reader.readAsDataURL(file);
  };

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  }, []);

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

  const handleProcess = async () => {
    if (!image) return;

    setIsProcessing(true);
    try {
      // Remove the data:image/xxx;base64, prefix
      const base64Data = image.split(",")[1];
      const res = await processScreenshot(base64Data, mimeType);
      setResult(res);
      toast.success("Testo estratto con successo!");
    } catch (error) {
      toast.error("Errore durante l'elaborazione dell'immagine.");
      console.error(error);
    } finally {
      setIsProcessing(false);
    }
  };

  const copyToClipboard = (text: string, type: "original" | "translated") => {
    navigator.clipboard.writeText(text);
    setCopied(type);
    toast.success("Copiato negli appunti!");
    setTimeout(() => setCopied(null), 2000);
  };

  const clearImage = () => {
    setImage(null);
    setResult(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="min-h-screen bg-[#fafafa] text-[#1a1a1a] font-sans selection:bg-orange-100 p-4 md:p-8">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Header */}
        <header className="text-center space-y-2 py-8">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <Badge variant="outline" className="mb-4 border-orange-200 text-orange-700 bg-orange-50 px-3 py-1">
              AI Powered OCR
            </Badge>
            <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-gray-900">
              Screenshot <span className="text-orange-600 italic">Extractor</span>
            </h1>
            <p className="text-gray-500 max-w-lg mx-auto text-lg">
              Carica uno screenshot per estrarre il testo e tradurlo istantaneamente in italiano.
            </p>
          </motion.div>
        </header>

        <main className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          {/* Left Column: Upload & Preview */}
          <section className="space-y-6">
            <Card className="border-none shadow-xl shadow-gray-200/50 overflow-hidden bg-white">
              <CardHeader className="pb-4">
                <CardTitle className="text-xl flex items-center gap-2">
                  <ImageIcon className="w-5 h-5 text-orange-500" />
                  Carica Immagine
                </CardTitle>
                <CardDescription>Trascina o seleziona uno screenshot</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {!image ? (
                  <div
                    onDrop={onDrop}
                    onDragOver={onDragOver}
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-gray-200 rounded-2xl p-12 text-center cursor-pointer hover:border-orange-300 hover:bg-orange-50/30 transition-all group"
                  >
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileChange}
                      className="hidden"
                      accept="image/*"
                    />
                    <div className="flex flex-col items-center gap-4">
                      <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center group-hover:bg-orange-100 transition-colors">
                        <Upload className="w-8 h-8 text-gray-400 group-hover:text-orange-600" />
                      </div>
                      <div className="space-y-1">
                        <p className="font-medium text-gray-700">Clicca per caricare</p>
                        <p className="text-sm text-gray-400">PNG, JPG, WebP fino a 10MB</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="relative rounded-xl overflow-hidden border border-gray-100 bg-gray-50 aspect-video flex items-center justify-center">
                      <img
                        src={image}
                        alt="Preview"
                        className="max-h-full max-w-full object-contain"
                      />
                      <Button
                        variant="destructive"
                        size="icon"
                        className="absolute top-2 right-2 rounded-full shadow-lg"
                        onClick={clearImage}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                    <Button
                      className="w-full h-12 text-lg bg-orange-600 hover:bg-orange-700 text-white rounded-xl shadow-lg shadow-orange-200 transition-all"
                      onClick={handleProcess}
                      disabled={isProcessing}
                    >
                      {isProcessing ? (
                        <>
                          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                          Elaborazione in corso...
                        </>
                      ) : (
                        <>
                          <Languages className="mr-2 h-5 w-5" />
                          Estrai e Traduci
                        </>
                      )}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </section>

          {/* Right Column: Results */}
          <section className="space-y-6">
            <AnimatePresence mode="wait">
              {result ? (
                <motion.div
                  key="result"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-6"
                >
                  {/* Original Text */}
                  <Card className="border-none shadow-xl shadow-gray-200/50 bg-white">
                    <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
                      <div className="space-y-1">
                        <CardTitle className="text-lg flex items-center gap-2">
                          <FileText className="w-4 h-4 text-gray-400" />
                          Testo Originale
                        </CardTitle>
                        <Badge variant="secondary" className="font-normal text-[10px] uppercase tracking-wider">
                          Lingua: {result.detectedLanguage}
                        </Badge>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 px-2"
                        onClick={() => copyToClipboard(result.originalText, "original")}
                      >
                        {copied === "original" ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                      </Button>
                    </CardHeader>
                    <CardContent>
                      <ScrollArea className="h-[200px] w-full rounded-md border border-gray-50 p-4 bg-gray-50/50">
                        <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">
                          {result.originalText}
                        </p>
                      </ScrollArea>
                    </CardContent>
                  </Card>

                  {/* Translated Text (if different) */}
                  {result.translatedText && result.translatedText !== result.originalText && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.2 }}
                    >
                      <div className="flex justify-center -my-3 relative z-10">
                        <div className="bg-orange-100 p-2 rounded-full border-4 border-white shadow-sm">
                          <ArrowRight className="w-4 h-4 text-orange-600" />
                        </div>
                      </div>
                      <Card className="border-none shadow-xl shadow-orange-100/50 bg-white ring-1 ring-orange-100">
                        <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
                          <div className="space-y-1">
                            <CardTitle className="text-lg flex items-center gap-2 text-orange-900">
                              <Languages className="w-4 h-4 text-orange-500" />
                              Traduzione Italiana
                            </CardTitle>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 px-2 hover:bg-orange-50"
                            onClick={() => copyToClipboard(result.translatedText!, "translated")}
                          >
                            {copied === "translated" ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4 text-orange-400" />}
                          </Button>
                        </CardHeader>
                        <CardContent>
                          <ScrollArea className="h-[200px] w-full rounded-md border border-orange-50 p-4 bg-orange-50/30">
                            <p className="text-orange-950 whitespace-pre-wrap leading-relaxed">
                              {result.translatedText}
                            </p>
                          </ScrollArea>
                        </CardContent>
                      </Card>
                    </motion.div>
                  )}
                </motion.div>
              ) : (
                <motion.div
                  key="placeholder"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="h-full flex flex-col items-center justify-center text-center p-12 space-y-4 border-2 border-dashed border-gray-100 rounded-3xl bg-gray-50/30"
                >
                  <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center shadow-sm">
                    <FileText className="w-10 h-10 text-gray-200" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-medium text-gray-600">Nessun risultato</h3>
                    <p className="text-sm text-gray-400 max-w-[200px]">
                      Carica un'immagine e clicca su "Estrai" per vedere i risultati qui.
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </section>
        </main>

        {/* Footer */}
        <footer className="pt-12 pb-8 text-center border-t border-gray-100">
          <p className="text-sm text-gray-400 flex items-center justify-center gap-1">
            Powered by <span className="font-semibold text-gray-600">Gemini 2.0 Flash</span>
          </p>
        </footer>
      </div>
      <Toaster position="bottom-center" />
    </div>
  );
}

