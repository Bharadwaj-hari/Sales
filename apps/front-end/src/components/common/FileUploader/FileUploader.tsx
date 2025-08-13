import React, { useRef, useState, useEffect } from "react";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import PauseIcon from "@mui/icons-material/Pause";
import ClearIcon from "@mui/icons-material/Clear";
import UploadImg from '../../../assets/icons/upload.png'

interface UploadFile {
    file: File;
    progress: number;
    uploading: boolean;
}

interface UploadProps {
    accept?: string;
    multiple?: boolean;
    maxFiles?: number;
    onUploadComplete?: (files: File[]) => void; // callback to send uploaded files to parent
}

const UploadComponent: React.FC<UploadProps> = ({
    accept = "*",
    multiple = true,
    maxFiles = 5,
    onUploadComplete,
}) => {
    const [files, setFiles] = useState<UploadFile[]>([]);
    const inputRef = useRef<HTMLInputElement>(null);

    const simulateUpload = (file: File) => {
        let progress = 0;
        const uploadingFile: UploadFile = { file, progress, uploading: true };
        setFiles((prev) => [...prev, uploadingFile]);

        const interval = setInterval(() => {
            progress += 5;
            setFiles((prevFiles) =>
                prevFiles.map((f) =>
                    f.file === file
                        ? {
                            ...f,
                            progress: Math.min(progress, 100),
                            uploading: progress < 100,
                        }
                        : f
                )
            );

            if (progress >= 100) {
                clearInterval(interval);
            }
        }, 300);
    };

    const handleFiles = (selectedFiles: FileList) => {
        const availableSlots = maxFiles - files.length;
        const newFiles = Array.from(selectedFiles).slice(0, availableSlots);

        newFiles.forEach((file) => simulateUpload(file));
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        if (e.dataTransfer.files) handleFiles(e.dataTransfer.files);
    };

    const removeFile = (file: File) => {
        setFiles((prev) => prev.filter((f) => f.file !== file));
    };

    useEffect(() => {
        const allUploaded =
            files.length > 0 && files.every((f) => f.progress === 100);
        if (allUploaded) {
            onUploadComplete?.(files.map((f) => f.file));
        }
    }, [files]);

    return (
        <div className="max-w-xl mx-auto p-4 rounded-xl bg-white shadow border border-gray-200">
            <p className="text-sm font-semibold text-gray-600 mb-2">Media Upload</p>
            <p className="text-[12px] font-normal text-gray-500 mb-2 m-0 p-0 mt-[-10px]">Add your documents here</p>
            <div
                onDrop={handleDrop}
                onDragOver={(e) => e.preventDefault()}
                onClick={() => inputRef.current?.click()}
                className="border-1 border-dashed border-coreColorOne p-8 rounded-md flex flex-col items-center justify-center cursor-pointer"
            >
                <img src={UploadImg} className="w-7 h-7 text-blue-500 mb-2" />
                <p className="font-semibold text-xs text-center text-gray-800">
                    Drag your file(s) to start uploading
                </p>
                <div className="flex items-center w-full gap-2 my-2">
                    <div className="border-t border-gray-300 flex-1" />
                    <p className="text-xs text-gray-500 whitespace-nowrap">OR</p>
                    <div className="border-t border-gray-300 flex-1" />
                </div>
                <button className="mt-1 px-2 py-1 border border-coreColorOne text-coreColorOne text-xs rounded-md bg-white hover:bg-blue-50 transition">
                    Browse files
                </button>
                <input
                    type="file"
                    hidden
                    multiple={multiple}
                    accept={accept}
                    ref={inputRef}
                    onChange={(e) => e.target.files && handleFiles(e.target.files)}
                />
                {accept && (
                    <p className="mt-2 text-xs text-gray-400">
                        Only supports: {accept.split(',').map(ext => ext.trim()).join(', ')}
                    </p>
                )}
            </div>

            <div className="mt-4 space-y-4">
                {files.map(({ file, progress, uploading }) => (
                    <div
                        key={file.name}
                        className="border-1 border-gray-300  rounded-lg px-3 py-2 relative bg-white"
                    >
                        <div className="flex justify-between items-center">
                            <span className="text-xs font-medium text-gray-700 truncate max-w-[75%]">
                                {file.name}
                            </span>
                            <div className="flex gap-2 ">
                                {uploading && (
                                    <PauseIcon className="w-4 h-4 text-gray-600 cursor-not-allowed" />
                                )}
                                <div
                                    className="flex items-center justify-center border-2 border-red-300 h-5 w-5 rounded-full bg-red-100 hover:bg-red-200 cursor-pointer"
                                    onClick={() => removeFile(file)}
                                >
                                    <ClearIcon className="text-red-500" style={{ fontSize: '12px' }} />
                                </div>
                            </div>
                        </div>
                        <div className="w-full bg-gray-200 h-1 rounded mt-2">
                            <div
                                className="bg-coreColorOne h-1 rounded transition-all duration-300"
                                style={{ width: `${progress}%` }}
                            ></div>
                        </div>
                        {uploading && (
                            <p className="text-xs text-gray-400 mt-1">
                                {progress}% • {Math.ceil((100 - progress) / 2)} seconds remaining
                            </p>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
};

export default UploadComponent;
