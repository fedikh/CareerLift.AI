import path from "path";

export const constructFileUrl = (filePath) => {
  if (!filePath) return null;
  const filename = path.basename(filePath);
  return `/uploads/${filename}`;
};
