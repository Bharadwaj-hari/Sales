import React from 'react';
import SimpleCard from '../Card';
import { Product } from 'interface/distributor.interface';

const ExampleCard = () => {
  return (
    <div className="p-4">
      <SimpleCard
        heading="500W Solar Panel"
        tags={['500W', 'Mono', 'Tier-1']}
        product={{
    id: 1,
    heading: "Solar Panel Set",
    wattPeak: 333,
    tags: ["Solar", "Panel", "Cell", "Batteries"],
    stocks: [
      {
        id: 2,
        location: "Bangalore",
        stockStatus: "Stock Available",
        stockCount: 22,
        price: "23,000"
      },
      {
        id: 3,
        location: "Delhi",
        stockStatus: "Limited Stocks",
        stockCount: 15,
        price: "23,500"
      },
      {
        id: 4,
        location: "Mumbai",
        stockStatus: "Not available",
        stockCount: 8,
        price: "24,000"
      },
      {
        id: 5,
        location: "Chennai",
        stockStatus: "Limited Stocks",
        stockCount: 12,
        price: "22,500"
      }
    ]
  }} 
        handler={(product) => console.log("handler triggered")}
      />
    </div>
  );
};

export default ExampleCard;
