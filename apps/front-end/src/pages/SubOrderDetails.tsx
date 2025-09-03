import { useState } from 'react';

// Stepper Component
interface StepperProps {
  currentStep: number;
  steps: { title: string }[];
}

const Stepper = ({ currentStep, steps }: StepperProps) => {
  return (
    <div className="flex items-center justify-between w-full mb-8">
      {steps.map((step, index) => (
        <div key={index} className="flex items-center flex-1">
          <div className="flex flex-col items-center">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center ${
                index <= currentStep
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-500'
              }`}
            >
              {index < currentStep ? '✓' : index + 1}
            </div>
            <div
              className={`text-xs mt-2 ${
                index <= currentStep ? 'text-blue-600' : 'text-gray-500'
              }`}
            >
              {step.title}
            </div>
          </div>
          {index < steps.length - 1 && (
            <div
              className={`flex-1 h-1 mx-2 ${
                index < currentStep ? 'bg-blue-600' : 'bg-gray-200'
              }`}
            ></div>
          )}
        </div>
      ))}
    </div>
  );
};

// Main Component
interface OrderData {
  customer: string;
  orderDate: string;
  totalValue: string;
  quantity: string;
  materialCode: string;
  materialDescription: string;
  wattPeak: string;
  salesPrice: string;
  incoterm: string;
  shipFrom: string;
  shipTo: string;
  paymentTerm: string;
  effectTo: string;
}

interface ActivityItem {
  user: string;
  action: string;
  date: string;
  timeAgo?: string;
}

const SideCarComponent = () => {
  const [orderData] = useState<OrderData>({
    customer: "Admit solar",
    orderDate: "20D",
    totalValue: "¥8,00,000/¥60,00,000",
    quantity: "$(2) 2:00",
    materialCode: "098695",
    materialDescription: "PV MODULE 5.0 LDOBA VSPH.72.35G.DS-36M_D",
    wattPeak: "45 kW",
    salesPrice: "15.00",
    incoterm: "CFF",
    shipFrom: "Chemical (101105)",
    shipTo: "Jaipur (101102)",
    paymentTerm: "Z002",
    effectTo: "Admit solar /backhaul (00876)"
  });

  const [activities] = useState<ActivityItem[]>([
    { user: "Prawen M", action: "created the sub order", date: "" },
    { user: "Sunil Kumar", action: "created SO", date: "" },
    { user: "Nessad on top", action: "", date: "On 16/09/2023 19:39", timeAgo: "On 12/09/2025 48h ago" }
  ]);

  const [comment, setComment] = useState("");

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* Stepper at the top */}
      <div className="bg-white p-6 shadow-md rounded-lg mb-6">
        <Stepper
          currentStep={2}
          steps={[
            { title: "Order Created" },
            { title: "Performa Invoice" },
            { title: "Payment received" },
            { title: "SO Created" },
            { title: "Dispatch order" },
          ]}
        />
      </div>

      {/* Main Content */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-800 mb-2">Side car</h1>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <p className="text-sm text-gray-500">50 N</p>
              <p className="text-lg font-semibold text-gray-800">{orderData.customer}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Order date</p>
              <p className="text-lg font-semibold text-gray-800">{orderData.orderDate}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Total Value</p>
              <p className="text-lg font-semibold text-gray-800">{orderData.totalValue}</p>
            </div>
          </div>
          <div className="mt-4">
            <p className="text-sm text-gray-500">Quantity/AW1</p>
            <p className="text-lg font-semibold text-gray-800">{orderData.quantity}</p>
          </div>
        </div>

        <hr className="my-6 border-gray-200" />

        <div className="mb-8">
          <h2 className="text-xl font-bold text-gray-800 mb-4">Product Details</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <p className="text-sm text-gray-500">Material Code</p>
              <p className="text-lg font-semibold text-gray-800">{orderData.materialCode}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Watt Peak</p>
              <p className="text-lg font-semibold text-gray-800">{orderData.wattPeak}</p>
            </div>
          </div>
          <div className="mt-4">
            <p className="text-sm text-gray-500">Material Description</p>
            <p className="text-lg font-semibold text-gray-800">{orderData.materialDescription}</p>
          </div>
          <div className="mt-4">
            <p className="text-sm text-gray-500">Sales Price Per Wp</p>
            <p className="text-lg font-semibold text-gray-800">{orderData.salesPrice}</p>
          </div>
          <button className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition">
            Add Line item
          </button>
        </div>

        <hr className="my-6 border-gray-200" />

        <div className="mb-8">
          <h2 className="text-xl font-bold text-gray-800 mb-4">Delivery Details</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <p className="text-sm text-gray-500">Incoterm</p>
              <p className="text-lg font-semibold text-gray-800">{orderData.incoterm}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Ship From</p>
              <p className="text-lg font-semibold text-gray-800">{orderData.shipFrom}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Ship To</p>
              <p className="text-lg font-semibold text-gray-800">{orderData.shipTo}</p>
            </div>
          </div>
        </div>

        <hr className="my-6 border-gray-200" />

        <div className="mb-8">
          <h2 className="text-xl font-bold text-gray-800 mb-4">Payment Details</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <p className="text-sm text-gray-500">Payment Term</p>
              <p className="text-lg font-semibold text-gray-800">{orderData.paymentTerm}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Effect To</p>
              <p className="text-lg font-semibold text-gray-800">{orderData.effectTo}</p>
            </div>
          </div>
        </div>

        <hr className="my-6 border-gray-200" />

        <div className="mb-8">
          <h2 className="text-xl font-bold text-gray-800 mb-4">Payment Document</h2>
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
            <p className="font-bold text-gray-700 mb-2">Drag & Drop</p>
            <p className="text-gray-500 mb-4">Or</p>
            <button className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition">
              Upload Documents
            </button>
          </div>
        </div>

        <hr className="my-6 border-gray-200" />

        {/* Activity Section at Bottom */}
        <div className="mt-8">
          <h2 className="text-xl font-bold text-gray-800 mb-4">Activity</h2>
          
          <div className="space-y-4 mb-6">
            {activities.map((activity, index) => (
              <div key={index} className="border-l-2 border-blue-500 pl-4 py-1">
                <p className="text-gray-800">
                  <span className="font-semibold">{activity.user}</span> {activity.action}
                </p>
                {activity.date && (
                  <p className="text-sm text-gray-500">{activity.date}</p>
                )}
                {activity.timeAgo && (
                  <p className="text-sm text-gray-500">{activity.timeAgo}</p>
                )}
              </div>
            ))}
          </div>
          
          <div>
            <textarea
              className="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows={3}
              placeholder="Write a comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
            <button className="mt-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition float-right">
              Post
            </button>
            <div className="clear-both"></div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SideCarComponent;