import Stepper from "./../components/common/Stepper/Stepper"
import Loader from "./../components/common/Spinner/Spinner";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useSalesStore } from "store/sales.store";
import OrderSplitModal from "./OrderSplitModel";
import SubOrdersDashboard from "./SubOrderList";
import { getAccountInformation } from "../Service/sales.service";
import ActivityTimeline, { ActivityItem } from "./activity";

export default function OrderDetailsCard() {
  const [showModal, setShowModal] = useState(false);
  const [account, setAccount] = useState({});
  const { id } = useParams();
  const navigate = useNavigate();
  const { getDataPerOrder, orderSelected: orderData } = useSalesStore();

  useEffect(() => {
    if (id) getDataPerOrder(id);
  }, [id, showModal]);

  useEffect(() => {
    const fetchOrderDetails = async () => {
      try {
        const response = await getAccountInformation(id.toString());
        setAccount(response);
      } catch (error) {
        console.error('Error fetching order details:', error);
      }
    };
    fetchOrderDetails();
  }, [id]);

const items: ActivityItem[] = [
  {
    id: 1,
    at: "08/25/2025 02:30 PM",
    user: { name: "Kavya Kadapatti", initials: "KK", color: "ring-emerald-500" },
    kind: "created",
    title: "created this",
  },
  {
    id: 2,
    at: "08/26/2025 09:46 AM",
    user: { name: "Shashank K", initials: "SK", color: "ring-green-500" },
    kind: "status",
    title: "Status changed from New to In Progress",
    meta: "Assignee set to darshan hegde",
  },
  {
    id: 3,
    at: "08/28/2025 09:49 AM",
    user: { name: "darshan hegde", initials: "DH", color: "ring-sky-500" },
    kind: "assignment",
    title: "Assignee changed from darshan hegde to Bharadwaj Haribal",
  },
  {
    id: 4,
    at: "08/28/2025 11:21 AM",
    user: { name: "darshan hegde", initials: "DH", color: "ring-sky-500" },
    kind: "dates",
    title: "Finish date set to 08/28/2025",
    meta: "Start date set to 08/28/2025 • Duration set to 1 day",
  },
  {
    id: 5,
    at: "09/02/2025 10:32 AM",
    user: { name: "darshan hegde", initials: "DH", color: "ring-sky-500" },
    kind: "status",
    title: "Status changed from In Progress to Closed",
  },
  {
    id: 6,
    at: "08/25/2025 03:10 PM",
    user: { name: "Shashank K", initials: "SK", color: "ring-green-500" },
    kind: "system",
    body:
      "Updated automatically by changing values within child work package ",
    link: { href: "#1155", label: "#1155" },
  },
];

  const navigateToBom = (material_id: string) => {
    navigate('/bom/' + material_id)

  }

  if (!orderData) return <div><Loader></Loader></div>;

  return (
    <div className="bg-[#f9f9f9] rounded-lg space-y-6 p-4">
      {/* Stepper */}
      <div className="bg-white p-4 shadow-sm rounded-md">
        <Stepper
          currentStep={0}
          steps={[
            { title: "Order Created" },
            // { title: "Performa Invoice" },
            { title: "Payment received" },
            { title: "SO Created" },
            // { title: "Production" },
            // { title: "PDI (Optional)" },
            // { title: "MDCC (Optional)" },
            { title: "Dispatch order" },
          ]}
        />
      </div>

      {/* Order Details */}
      <div className="bg-white p-4 rounded-md shadow-sm">
        <div className="flex justify-between items-start mb-4">
          <h3 className="font-medium text-blue-800">Order Details</h3>
          <div className="flex gap-2">

            <button className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded hover:bg-blue-700" onClick={() => setShowModal(true)}>
              + Split order
            </button>
          </div>
        </div>
        <div className="flex flex-row gap-10">
          <div>
            <div className="text-gray-500">Order ID</div>
            <div>{orderData.quote_Id}</div>
          </div>
          <div>
            <div className="text-gray-500">Customer</div>
            <div>{orderData.sales_organization}</div>
          </div>
          <div>
            <div className="text-gray-500">Order date</div>
            <div>{orderData.document_date}</div>
          </div>
          <div>
            <div className="text-gray-500">Total Value</div>
            <div>₹{Number(orderData.total_price).toLocaleString("en-IN")}</div>
          </div>
        </div>
      </div>

      {/* Product Details */}
      <div className="bg-white p-4 rounded-md shadow-sm">
        <h3 className="font-medium text-blue-800 mb-4">Product Details</h3>
        {orderData.lineItems?.map((item) => (
          <div
            key={item.id}
            className="grid grid-cols-1 md:grid-cols-5 gap-4 text-sm border-t pt-3 mt-3 first:border-none first:pt-0 first:mt-0"
          >
            <div>
              <div className="text-gray-500">Product Code</div>
              <div className="text-blue-600 font-medium underline cursor-pointer" onClick={() => navigateToBom(item.material_code as string)}>
                {item.material_code}
              </div>
              <div className="text-xs text-blue-400 italic">
                Click here to view BOM details
              </div>
            </div>
            <div>
              <div className="text-gray-500">Product Name</div>
              <div>{orderData.quote_name}</div>
            </div>
            <div>
              <div className="text-gray-500">Watt Peak</div>
              <div>{orderData.total_watt_peak_order} Wp</div>
            </div>
            <div>
              <div className="text-gray-500">Quantity</div>
              <div>{item.quantity}</div>
            </div>
            <div>
              <div className="text-gray-500">Sales Price Per Wp</div>
              <div>{item.sales_price_per_wp}</div>
            </div>
          </div>
        ))}
      </div>
      {orderData.splitOrders.length > 0 && <SubOrdersDashboard subOrders={orderData.splitOrders}></SubOrdersDashboard>}
      {/* Delivery Details */}
      <div className="bg-white p-4 rounded-md shadow-sm">
        <h3 className="font-medium text-blue-800 mb-4">Delivery Details</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div>
            <div className="text-gray-500">Incoterm</div>
            <div>{orderData.incoterms}</div>
          </div>
          <div>
            <div className="text-gray-500">Ship From</div>
            <div>{orderData.ship_from}</div>
          </div>
          <div>
            <div className="text-gray-500">Ship To</div>
            <div>{orderData.ship_to}</div>
          </div>
        </div>
      </div>

      {/* Payment Details */}
      <div className="bg-white p-4 rounded-md shadow-sm">
        <h3 className="font-medium text-blue-800 mb-4">Payment Details</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div>
            <div className="text-gray-500">Payment Term</div>
            <div>{orderData.paymentTerm || "Z002"}</div>
          </div>
          <div>
            <div className="text-gray-500">Billed To</div>
            <div>{orderData.billedTo || "Adani Solar Jharkhand (00876)"}</div>
          </div>
        </div>
      </div>

      {/* Totals */}
      <div className="bg-white rounded-md shadow-sm p-4">
        {/* Header */}
        <h2 className="text-sm font-semibold text-blue-600 mb-4">
          Payment Details
        </h2>

        <div className="flex flex-col md:flex-row justify-between items-start md:items-start gap-6">
          {/* Left side */}
          <div className="space-y-3 text-sm text-gray-700">
            <div>
              <span className="font-medium text-gray-500">Payment Term</span>
              <div className="text-gray-900">{orderData.payment_term_cost}</div>
            </div>
            <div>
              <span className="font-medium text-gray-500">Billed To</span>
              <div className="text-gray-900">{orderData.opportunity.account.bill_to_name}</div>
            </div>
          </div>

          {/* Right side */}
          <div className="w-full md:w-1/2 text-sm">
            <div className="flex justify-between py-1">
              <span className="font-medium text-gray-600">Total order amount</span>
              <span className="font-bold text-gray-900 text-lg">
                ₹{Number(orderData.total_price).toLocaleString("en-IN")}
              </span>
            </div>

            <div className="flex justify-between py-1">
              <span className="font-medium text-gray-600">Received amount</span>
              <span className="font-bold bg-gray-100 px-2 py-0.5 rounded">
                ₹{Number(orderData.received_amount || 0).toLocaleString("en-IN")}
              </span>
            </div>

            <div className="border-t border-dashed my-2" />

            <div className="flex justify-between py-1">
              <span className="font-medium text-gray-600">Pending amount</span>
              <span className="font-bold text-blue-600 underline cursor-pointer">
                ₹{Number(orderData.total_price - (orderData.received_amount || 0)).toLocaleString("en-IN")}
              </span>
            </div>
          </div>

          {showModal && <OrderSplitModal
            orderId={orderData.quote_Id}
            customerName={orderData.opportunity.account.account_name}
            orderDate="2023-08-15"
            originalMaterials={orderData.lineItems.map((v) => {
              return {
                materialCode: v.material_code,
                quantity: v.quantity,
                grand_total:orderData.grand_total

              }
            })}

            onClose={() => setShowModal(false)} isOpen={showModal} />}
             
              
        </div>
      </div>

 <div className="flex justify-between py-1"><ActivityTimeline items={items} newestAtBottom  className="bg-white p-4"/></div>
    </div>
  );
}







