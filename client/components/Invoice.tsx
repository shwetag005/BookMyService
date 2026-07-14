import {
  Card,
  CardContent,
} from "@/components/ui/card";

import { Button } from "@/components/ui/button";

export default function Invoice({
  booking,
}: any) {

  const handlePrint = () => {

    window.print();
  };

  return (

    <div className="p-8 bg-white text-black min-h-screen">

      <div className="max-w-3xl mx-auto border rounded-xl p-8">

        {/* Header */}

        <div className="flex justify-between items-start border-b pb-5">

          <div>

            <h1 className="text-3xl font-bold">
              ServiceFlow
            </h1>

            <p className="text-sm text-gray-500">
              Service Invoice
            </p>

          </div>

          <div className="text-right">

            <p className="font-semibold">
              Invoice #
            </p>

            <p>
              {booking?._id}
            </p>

          </div>

        </div>

        {/* Customer */}

        <div className="grid grid-cols-2 gap-8 py-6 border-b">

          <div>

            <h2 className="font-semibold mb-2">
              Customer Details
            </h2>

            <p>
              {booking?.customerName}
            </p>

            <p>
              {booking?.customerEmail}
            </p>

            <p>
              {booking?.customerPhone}
            </p>

          </div>

          <div>

            <h2 className="font-semibold mb-2">
              Provider Details
            </h2>

            <p>
              {
                booking?.providerId
                  ?.name
              }
            </p>

            <p>
              {
                booking?.providerId
                  ?.phone
              }
            </p>

          </div>

        </div>

        {/* Service */}

        <div className="py-6 border-b">

          <h2 className="font-semibold mb-4">
            Service Details
          </h2>

          <div className="space-y-2">

            <div className="flex justify-between">

              <span>
                Service
              </span>

              <span>
                {
                  booking?.serviceTitle
                }
              </span>

            </div>

            <div className="flex justify-between">

              <span>
                Booking Date
              </span>

              <span>

                {
                  booking?.date

                    ? new Date(
                        booking.date
                      ).toLocaleDateString(
                        "en-IN"
                      )

                    : "N/A"
                }

              </span>

            </div>

            <div className="flex justify-between">

              <span>
                Time Slot
              </span>

              <span>
                {
                  booking?.timeSlot
                }
              </span>

            </div>

          </div>

        </div>

        {/* Payment */}

        <div className="py-6">

          <h2 className="font-semibold mb-4">
            Payment Summary
          </h2>

          <div className="space-y-3">

            <div className="flex justify-between">

              <span>
                Service Charges
              </span>

              <span>

                ₹

                {
                  booking
                    ?.paymentDetails
                    ?.selfCharges
                }

              </span>

            </div>

            <div className="flex justify-between">

              <span>
                Material Cost
              </span>

              <span>

                ₹

                {
                  booking
                    ?.paymentDetails
                    ?.materialCost
                }

              </span>

            </div>

            <div className="flex justify-between font-bold text-lg border-t pt-3">

              <span>
                Total
              </span>

              <span>

                ₹

                {
                  booking
                    ?.paymentDetails
                    ?.total
                }

              </span>

            </div>

            <div className="flex justify-between">

              <span>
                Payment Status
              </span>

              <span className="font-medium">

                {
                  booking
                    ?.paymentDetails
                    ?.paymentStatus
                }

              </span>

            </div>

          </div>

        </div>

        {/* Footer */}

        <div className="border-t pt-6 text-center text-sm text-gray-500">

          Thank you for choosing ServiceFlow

        </div>

        {/* Button */}

        <div className="mt-8 flex justify-end print:hidden">

          <Button
            onClick={handlePrint}
          >

            Download Invoice

          </Button>

        </div>

      </div>

    </div>
  );
}