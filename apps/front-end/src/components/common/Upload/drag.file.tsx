import React, { useEffect, useRef, useState } from "react";
import { useUploadActions, useUploadedFiles } from "../../store/upload.store";
import styled from "styled-components";
import { useUserInfo } from "../../store/auth.store";

interface IMiniUploadContainer {
    children: React.ReactNode;
    id:string;
    onClick?: () => void;
    width?: string;
    height?: string;
    position?: "absolute" | "relative" | "fixed" | "static";
    top?: string;
    right?: string;
    bottom?: string;
    left?: string;
    className?:any
}

const MiniUploadContainer = ({
    children,
    id,
    width = "70px",
    height = "50px",
    position = "absolute",
    top,
    right,
    bottom,
    left,
    className
}: IMiniUploadContainer) => {
 
    const fileInputRef = useRef<HTMLInputElement>(null);
    const userInfo=useUserInfo();
    const handleClick = (e) => {
        if (e.target == e.currentTarget) {
             e.stopPropagation();
        fileInputRef.current?.click();
        handleFileChange(e);
    }
    };

    const { uploadDocumentsAction, getUploadedDocumentsAction } = useUploadActions();
    const [files, setFiles] = useState<File[]>([]);
    const FileList = useUploadedFiles();
    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        const droppedFiles = Array.from(e.dataTransfer.files);
        setFiles((prev) => [...prev, ...droppedFiles]);
    };

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation()
        e.stopPropagation();
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        e.stopPropagation()
        if (e.target.files) {
            const selectedFiles = Array.from(e.target.files);
            setFiles((prev) => [...prev, ...selectedFiles]);
        }
    };

    const handleUpload = async () => {
        if (files.length === 0) return;
        
        await uploadDocumentsAction({
            createdBy: userInfo.id,
            materialId:id,
            files: files
        });
        // await getUploadedDocumentsAction();
        setFiles([]); // Clear after upload
    };
    useEffect(() => {
        if (files.length > 0) {
            handleUpload();
        }
    }, [files]);


    return (
        <StyledMiniUploadContainer
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onClick={handleClick}
            width={width}
            height={height}
            position={position}
            top={top}
            right={right}
            bottom={bottom}
            left={left}
            className={className}
        >
            {children}
            <input
                type="file"
                multiple
                style={{ display: "none" }}
                ref={fileInputRef}
                onChange={handleFileChange}
            />
        </StyledMiniUploadContainer>
    );
};

const StyledMiniUploadContainer = styled.div<{
    width: string;
    height: string;
    position: string;
    top?: string;
    right?: string;
    bottom?: string;
    left?: string;
}>`

`;

export default MiniUploadContainer;



