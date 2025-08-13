import Dialog from "../components/common/Dialog/Dialog";
import Modal from "../components/common/Modal/Modal";
import { useState } from "react";
import { toast } from "react-toastify";


const PopUpView = () => {

    const [rightModal, setRightModalOpen] = useState(false)
    const [leftModal, setleftModalOpen] = useState(false)
    const [successModal, setSuccessModal] = useState(false)
    const [currentStep, setCurrentStep] = useState(1);
    const [failedModal, setfailedModal] = useState(false)
    const [failedOpen, setFailedModal] = useState(false)
    const openModal = () => setIsModalOpen(true);
    const closeModal = () => {
        setRightModalOpen(false)
        setIsModalOpen(false);
    }
    const [isModalOpen, setIsModalOpen] = useState(false);

    const handleDelete = () => {
        alert("Confirmed!");
        setOpen(false);
    };

    const handleCancel = () => {
        console.log("Cancelled");
        setOpen(false);
    };
    const [open, setOpen] = useState(false);

    return (

        <div>
            <div className="flex flex-wrap gap-2 mt-12">
                <button className="bg-coreColorOne px-2 py-1 rounded-lg text-white " onClick={() => setOpen(true)}>Test Confirm Dialog</button>
                <button className="bg-coreColorOne px-2 py-1 rounded-lg text-white " onClick={() => setFailedModal(true)}>Test Delete Dialog</button>
                <button className="bg-coreColorOne px-2 py-1 rounded-lg text-white " onClick={() => setSuccessModal(true)}>Test Success Dialog</button>
                <button className="bg-coreColorOne px-2 py-1 rounded-lg text-white " onClick={() => setfailedModal(true)}>Test Failed Dialog</button>
                <button className="bg-coreColorOne px-2 py-1 rounded-lg text-white " onClick={() => setIsModalOpen(true)}>Test Modal</button>
                <button className="bg-coreColorOne px-2 py-1 rounded-lg text-white " onClick={() => setleftModalOpen(true)}>Test Left Modal</button>
                <button className="bg-coreColorOne px-2 py-1 rounded-lg text-white " onClick={() => setRightModalOpen(true)}>Test Right Modal</button>
                <button className="bg-coreColorOne px-2 py-1 rounded-lg text-white " onClick={() => toast.success('Success')}>Toast</button>
                <button className="bg-coreColorOne px-2 py-1 rounded-lg text-white " onClick={() => toast.error('Failed')}>Toast Error</button>
            </div>
            <Dialog
                open={open}
                type="success"
                title="Are you sure?"
                message="This action will permanently make your action."
                onClose={() => setOpen(false)}
                buttons={[
                    {
                        label: "close",
                        type: "default",
                        onClick: handleCancel,
                    },
                    {
                        label: "Confirm",
                        type: "primary",
                        onClick: handleDelete,
                    },
                ]}
            />


            <Dialog
                open={failedOpen}
                type="delete"
                title="Are you sure?"
                message="This action will permanently make your action."
                onClose={() => setFailedModal(false)}
                buttons={[
                    {
                        label: "close",
                        type: "default",
                        onClick: () => setFailedModal(false),
                    },
                    {
                        label: "Delete",
                        type: "danger",
                        onClick: handleDelete,
                    },
                ]}
            />

            <Dialog
                open={successModal}
                type="success"
                title="Success"
                message="Your activity is successfully completed"
                onClose={() => setSuccessModal(false)}
                buttons={[
                    {
                        label: "OK",
                        type: "default",
                        onClick: () => setSuccessModal(false),
                    },
                ]}
            />

            <Dialog
                open={failedModal}
                type="failed"
                title="Failed"
                message="Your activity is failed"
                onClose={() => setfailedModal(false)}
                buttons={[
                    {
                        label: "OK",
                        type: "danger",
                        onClick: () => setfailedModal(false),
                    },
                ]}
            />


            <Modal
                isOpen={rightModal}
                onRequestClose={closeModal}
                onConfirm={() => {
                    closeModal();
                }}
                title="Title"
                subTitle="This is the subtitle"
                position="right"
                size="lg"
            >
                <p className="text-gray-700 mb-4">
                    This is the content inside the modal. You can place any custom components or forms here.
                </p>
                <p className="text-gray-700 mb-4">
                    This is the content inside the modal. You can place any custom components or forms here.
                </p>
                <p className="text-gray-700 mb-4">
                    This is the content inside the modal. You can place any custom components or forms here.
                </p>
            </Modal>

            <Modal
                isOpen={isModalOpen}
                onRequestClose={closeModal}
                onConfirm={() => {
                    closeModal();
                }}
                title="Title"
                subTitle="This is the subtitle"
                position="center"
                size="lg"
            >
                <p className="text-gray-700 mb-4">
                    This is the content inside the modal. You can place any custom components or forms here.
                </p>
                <p className="text-gray-700 mb-4">
                    This is the content inside the modal. You can place any custom components or forms here.
                </p>
                <p className="text-gray-700 mb-4">
                    This is the content inside the modal. You can place any custom components or forms here.
                </p>
            </Modal>
            <Modal
                isOpen={leftModal}
                onRequestClose={() => setleftModalOpen(false)}
                onConfirm={() => {
                    setleftModalOpen(false)
                }}
                title="Title"
                subTitle="This is the subtitle"
                position="left"
                size="lg"
            >
                <p className="text-gray-700 mb-4">
                    This is the content inside the modal. You can place any custom components or forms here.
                </p>
                <p className="text-gray-700 mb-4">
                    This is the content inside the modal. You can place any custom components or forms here.
                </p>
                <p className="text-gray-700 mb-4">
                    This is the content inside the modal. You can place any custom components or forms here.
                </p>
            </Modal>
        </div>
    )
}

export default PopUpView;