import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Volume2, Radio, XCircle } from 'lucide-react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { AnalysisResult } from '../types';

interface LiveInterfaceProps {
    analysisContext: AnalysisResult | null;
}

const LiveInterface: React.FC<LiveInterfaceProps> = ({ analysisContext }) => {
    const [isActive, setIsActive] = useState(false);
    const [status, setStatus] = useState<string>("Ready to connect");
    const [volume, setVolume] = useState(0);

    // Refs for audio handling
    const inputAudioContextRef = useRef<AudioContext | null>(null);
    const outputAudioContextRef = useRef<AudioContext | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
    const nextStartTimeRef = useRef<number>(0);
    const sessionRef = useRef<any>(null);

    // Function to encode PCM data to base64
    const encode = (bytes: Uint8Array) => {
        let binary = '';
        const len = bytes.byteLength;
        for (let i = 0; i < len; i++) {
            binary += String.fromCharCode(bytes[i]);
        }
        return btoa(binary);
    };

    // Function to decode base64 to raw bytes
    const decode = (base64: string) => {
        const binaryString = atob(base64);
        const len = binaryString.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
            bytes[i] = binaryString.charCodeAt(i);
        }
        return bytes;
    };

    // Helper to create blob for API
    const createBlob = (data: Float32Array) => {
        const l = data.length;
        const int16 = new Int16Array(l);
        for (let i = 0; i < l; i++) {
            int16[i] = data[i] * 32768;
        }
        return {
            data: encode(new Uint8Array(int16.buffer)),
            mimeType: 'audio/pcm;rate=16000',
        };
    };

    const decodeAudioData = async (
        data: Uint8Array,
        ctx: AudioContext,
        sampleRate: number,
        numChannels: number,
    ): Promise<AudioBuffer> => {
        const dataInt16 = new Int16Array(data.buffer);
        const frameCount = dataInt16.length / numChannels;
        const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

        for (let channel = 0; channel < numChannels; channel++) {
            const channelData = buffer.getChannelData(channel);
            for (let i = 0; i < frameCount; i++) {
                channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
            }
        }
        return buffer;
    };

    const startSession = async () => {
        try {
            setStatus("Requesting microphone...");
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            streamRef.current = stream;

            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
            
            // Audio Context Setup
            const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
            const outputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
            inputAudioContextRef.current = inputCtx;
            outputAudioContextRef.current = outputCtx;
            
            const outputNode = outputCtx.createGain();
            outputNode.connect(outputCtx.destination); // Ensure output connects to speakers

            setStatus("Connecting to Gemini Live...");

            const systemInstruction = analysisContext 
                ? `You are an ad optimization assistant. You have the following analysis data: Net Profit ${analysisContext.netProfit}, Bad Countries: ${analysisContext.badCountries.join(', ')}. Discuss this.` 
                : "You are an ad optimization assistant. Ask the user to upload data first, but feel free to chat about general strategies.";

            const sessionPromise = ai.live.connect({
                model: 'gemini-2.5-flash-native-audio-preview-09-2025',
                callbacks: {
                    onopen: () => {
                        setStatus("Connected. Listening...");
                        setIsActive(true);

                        // Setup Input Stream Processing
                        const source = inputCtx.createMediaStreamSource(stream);
                        const scriptProcessor = inputCtx.createScriptProcessor(4096, 1, 1);
                        
                        scriptProcessor.onaudioprocess = (e) => {
                            const inputData = e.inputBuffer.getChannelData(0);
                            
                            // Simple visualizer
                            let sum = 0;
                            for(let i = 0; i < inputData.length; i++) sum += inputData[i] * inputData[i];
                            setVolume(Math.sqrt(sum / inputData.length) * 100);

                            const pcmBlob = createBlob(inputData);
                            sessionPromise.then(session => session.sendRealtimeInput({ media: pcmBlob }));
                        };

                        source.connect(scriptProcessor);
                        scriptProcessor.connect(inputCtx.destination);
                    },
                    onmessage: async (message: LiveServerMessage) => {
                        const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
                        if (base64Audio) {
                            nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputCtx.currentTime);
                            
                            const audioBuffer = await decodeAudioData(
                                decode(base64Audio),
                                outputCtx,
                                24000,
                                1
                            );
                            
                            const source = outputCtx.createBufferSource();
                            source.buffer = audioBuffer;
                            source.connect(outputNode);
                            
                            source.addEventListener('ended', () => {
                                sourcesRef.current.delete(source);
                            });

                            source.start(nextStartTimeRef.current);
                            nextStartTimeRef.current += audioBuffer.duration;
                            sourcesRef.current.add(source);
                        }
                    },
                    onclose: () => {
                        setStatus("Disconnected");
                        setIsActive(false);
                    },
                    onerror: (e) => {
                        console.error(e);
                        setStatus("Error occurred");
                        setIsActive(false);
                    }
                },
                config: {
                    responseModalities: [Modality.AUDIO],
                    speechConfig: {
                        voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } }
                    },
                    systemInstruction: systemInstruction,
                }
            });
            sessionRef.current = sessionPromise;

        } catch (err) {
            console.error("Failed to start session:", err);
            setStatus("Failed to connect");
            setIsActive(false);
        }
    };

    const stopSession = async () => {
        if (sessionRef.current) {
             const session = await sessionRef.current;
        }
        
        streamRef.current?.getTracks().forEach(t => t.stop());
        inputAudioContextRef.current?.close();
        outputAudioContextRef.current?.close();
        
        setIsActive(false);
        setStatus("Session ended");
        setVolume(0);
    };

    return (
        <div className="flex flex-col items-center justify-center h-[calc(100vh-140px)] space-y-8 animate-fade-in p-6">
            <div className={`relative w-48 h-48 flex items-center justify-center rounded-full transition-all duration-300 ${isActive ? "bg-red-50 dark:bg-red-900/20" : "bg-slate-100 dark:bg-slate-800"}`}>
                {/* Visualizer Rings */}
                {isActive && (
                    <>
                        <div className="absolute inset-0 rounded-full border-4 border-red-500 opacity-20 animate-ping" style={{ animationDuration: '2s' }}></div>
                        <div className="absolute inset-2 rounded-full border-4 border-red-500 opacity-40 animate-ping" style={{ animationDuration: '1.5s' }}></div>
                        <div 
                            className="absolute inset-0 rounded-full bg-red-200 dark:bg-red-800 opacity-20 transition-transform duration-75"
                            style={{ transform: `scale(${1 + Math.min(volume * 0.1, 0.5)})` }}
                        ></div>
                    </>
                )}
                
                <div className={`z-10 w-32 h-32 rounded-full flex items-center justify-center shadow-lg transition-colors ${isActive ? "bg-red-500 text-white" : "bg-white dark:bg-slate-700 text-slate-400 dark:text-slate-300"}`}>
                    {isActive ? <Mic className="w-12 h-12" /> : <MicOff className="w-12 h-12" />}
                </div>
            </div>

            <div className="text-center space-y-2">
                <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Voice Assistant</h2>
                <p className={`text-sm font-medium ${isActive ? "text-red-500 dark:text-red-400" : "text-slate-500 dark:text-slate-400"}`}>
                    {status}
                </p>
                {analysisContext && (
                    <p className="text-xs text-slate-400 dark:text-slate-500 max-w-xs mx-auto">
                        Connected to campaign context.
                    </p>
                )}
            </div>

            <button
                onClick={isActive ? stopSession : startSession}
                className={`px-8 py-3 rounded-full font-bold text-white shadow-lg transition-transform active:scale-95 flex items-center space-x-2 ${
                    isActive 
                    ? "bg-slate-800 dark:bg-slate-700 hover:bg-slate-900 dark:hover:bg-slate-600" 
                    : "bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-90"
                }`}
            >
                {isActive ? (
                    <>
                        <XCircle className="w-5 h-5" />
                        <span>End Conversation</span>
                    </>
                ) : (
                    <>
                        <Radio className="w-5 h-5" />
                        <span>Start Talking</span>
                    </>
                )}
            </button>
        </div>
    );
};

export default LiveInterface;