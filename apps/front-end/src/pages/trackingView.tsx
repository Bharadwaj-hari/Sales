import Stepper from "../components/common/Stepper/Stepper";


const TrackingView = () => {

    return (

        <div>
            <div className="mt-10 px-20 min-h-screen">
                <Stepper
                    currentStep={2}
                    steps={[
                        { title: "Cart", description: "Choose items" },
                        { title: "Address", description: "Enter delivery info" },
                        { title: "Payment", description: "Add card" },
                        { title: "Review", description: "Final check" },
                    ]}
                />
            </div>
        </div>
    )
}
export default TrackingView;