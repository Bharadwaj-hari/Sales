import { randomInt } from "crypto";

export const generateRandomNumbers = (): number => {
  return randomInt(100000, 1000000); // Generate a 6-digit OTP
};




export function calculateUploadProgress(data:any) {
  const { users, orders } = data;

  const progressByUser = {};

  // Step 1: Map user -> Set of required (materialId + docNameId)
  for (const order of orders) {
    for (const vendor of order.vendor) {
      const key = vendor.id;
      if (!progressByUser[key]) {
        progressByUser[key] = {
          userId: vendor.id,
          userName: vendor.firstName + (vendor.lastName ? ` ${vendor.lastName}` : ''),
          requiredSet: new Set(),
          uploadedSet: new Set(),
        };
      }

      for (const material of order.materials) {
        for (const req of material.documentRequirements || []) {
          if (req.required) {
            const docKey = `${material.id}_${req.documentName.id}`;
            progressByUser[key].requiredSet.add(docKey);
          }
        }
      }
    }
  }

  // Step 2: Map user -> Uploaded (materialId + docNameId) from user.document[]
  for (const user of users) {
    const key = user.id;
    if (!progressByUser[key]) {
      progressByUser[key] = {
        userId: key,
        userName: user.firstName + (user.lastName ? ` ${user.lastName}` : ''),
        requiredSet: new Set(),
        uploadedSet: new Set(),
      };
    }

    for (const doc of user.document || []) {
      if (doc.material && doc.material.id && doc.material.documentRequirements?.length) {
        const docNameId = doc.material.documentRequirements[0]?.documentName?.id;
        if (doc.material.id && docNameId) {
          const docKey = `${doc.material.id}_${docNameId}`;
          progressByUser[key].uploadedSet.add(docKey);
        }
      }
    }
  }

  // Step 3: Calculate progress
  return Object.values(progressByUser).map((entry:any) => {
    const uploadedCount = Array.from(entry?.uploadedSet).filter((key) =>
      entry?.requiredSet.has(key)
    ).length;
    const totalRequired = entry.requiredSet.size;
    const percentage = totalRequired ? Math.round((uploadedCount / totalRequired) * 100) : 0;

    return {
      userId: entry.userId,
      userName: entry.userName,
      uploaded: uploadedCount,
      required: totalRequired,
      percentage,
    };
  });
}


export function getUploadProgressByOrder(data:any) {
  const { users, orders } = data;

  // Step 1: Build a set of uploaded keys: `${userId}_${materialId}_${documentNameId}`
  const uploadedSet = new Set();
  users.forEach(user => {
    user.document?.forEach(doc => {
      const materialId = doc.material?.id;
      const docReqs = doc.material?.documentRequirements || [];
      const docNameId = docReqs[0]?.documentName?.id;
      if (user.id && materialId && docNameId) {
        uploadedSet.add(`${user.id}_${materialId}_${docNameId}`);
      }
    });
  });

  // Step 2: For each order, count required & uploaded documents
  const result = [];

  for (const order of orders) {
    let required = 0;
    let uploaded = 0;

    for (const vendor of order.vendor) {
      for (const material of order.materials) {
        const reqs = material.documentRequirements || [];
        for (const req of reqs) {
          if (req.required) {
            required += 1;
            const key = `${vendor.id}_${material.id}_${req.documentName.id}`;
            if (uploadedSet.has(key)) {
              uploaded += 1;
            }
          }
        }
      }
    }

    result.push({
      orderId: order.id,
      required,
      uploaded,
      percentage: required > 0 ? Math.round((uploaded / required) * 100) : 0,
    });
  }

  return result;
}

export function getUploadProgressByMaterial(data) {
  const { users, orders } = data;

  const uploadedSet = new Set();
  const requiredMap = new Map();

  // 1. Collect uploaded documents
  users.forEach(user => {
    (user.document || []).forEach(doc => {
      const materialId = doc.material?.id;
      const docReqs = doc.material?.documentRequirements || [];
      const docNameId = docReqs[0]?.documentName?.id;
      if (user.id && materialId && docNameId) {
        uploadedSet.add(`${user.id}_${materialId}_${docNameId}`);
      }
    });
  });

  // 2. Build required document count per material code
  orders.forEach(order => {
    order.materials.forEach(material => {
      const materialId = material.id;
      const materialCodes = material.material_code || [];

      for (const code of materialCodes) {
        if (!requiredMap.has(code)) {
          requiredMap.set(code, {
            materialId,
            required: 0,
            uploaded: 0,
          });
        }

        const docReqs = material.documentRequirements || [];

        docReqs.forEach(req => {
          if (req.required) {
            requiredMap.get(code).required += order.vendor.length;

            order.vendor.forEach(vendor => {
              const key = `${vendor.id}_${materialId}_${req.documentName.id}`;
              if (uploadedSet.has(key)) {
                requiredMap.get(code).uploaded += 1;
              }
            });
          }
        });
      }
    });
  });

  // 3. Format result
  return Array.from(requiredMap.entries()).map(([materialCode, data]) => ({
    materialCode,
    materialId: data.materialId,
    required: data.required,
    uploaded: data.uploaded,
    percentage: data.required > 0 ? Math.round((data.uploaded / data.required) * 100) : 0,
  }));
}

export function getTotalUploadStatus(data:any) {
  const { users, orders } = data;

  const uploadedDocsMap = new Map();

  // 1. Map all uploaded docs by user-material-docName with their approval status
  users.forEach(user => {
    user.document?.forEach(doc => {
      const materialId = doc.material?.id;
      const docReqs = doc.material?.documentRequirements || [];
      const docNameId = docReqs[0]?.documentName?.id;

      if (user.id && materialId && docNameId) {
        const key = `${user.id}_${materialId}_${docNameId}`;
        uploadedDocsMap.set(key, doc.isApproved || 'pending');
      }
    });
  });

  // 2. Accumulate totals
  let totalRequiredDocs = 0;
  let approved = 0;
  let pendingReview = 0;

  orders.forEach(order => {
    order.materials.forEach(material => {
      const reqs = material.documentRequirements || [];

      reqs.forEach(req => {
        if (req.required) {
          order.vendor.forEach(vendor => {
            totalRequiredDocs++;

            const key = `${vendor.id}_${material.id}_${req.documentName.id}`;
            const status = uploadedDocsMap.get(key);

            if (status === 'approved') approved++;
            else if (status === 'pending') pendingReview++;
            // else: considered inProgress
          });
        }
      });
    });
  });

  const inProgress = totalRequiredDocs - (approved + pendingReview);

  return {
    approved,
    pendingReview,
    inProgress,
    totalRequiredDocs,
  };
}




