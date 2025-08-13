import { useState } from "react";
import UploadComponent from "../components/common/FileUploader/FileUploader";



const FileUploadView = () => {
    const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);

    const handleUploadComplete = (files: File[]) => {
        console.log("Uploaded files:", files);
        setUploadedFiles(files); // Store them in state if needed
    };

    return (
        <div className="w-full mt-3 min-h-screen flex gap-5">
            <div className="flex flex-col">
                <p className="text-sm text-zinc-600 p-3"> File Uploads</p>

                {/* <p className="text-sm text-zinc-600 p-3">Multiple File Uploads</p> */}
                <UploadComponent
                    accept=".jpg,.png,.svg"
                    multiple={true} maxFiles={5}
                    onUploadComplete={handleUploadComplete}
                />
            </div>
            {/* <div className="flex flex-col">
                <p className="text-sm text-zinc-600 p-3">Single File Uploads</p>
                <UploadComponent
                    accept=".jpg,.png,.svg"
                    multiple={false} maxFiles={5}
                    onUploadComplete={handleUploadComplete}
                />
            </div> */}
        </div>
    )
}
export default FileUploadView;