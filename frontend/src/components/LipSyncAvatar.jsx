import React, { useEffect, useState } from "react";
import avatarImage from "../inter_2.webp";

export default function LipSyncAvatar() {
  const [talking, setTalking] = useState(false);

  useEffect(() => {
    const start = Date.now();
    let open = false;

    const interval = setInterval(() => {
      const elapsed = Date.now() - start;
      open = !open;
      setTalking(open);

      if (elapsed >= 2000) {
        clearInterval(interval);
        setTalking(false);
      }
    }, 90);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="lip-sync-demo">
      <div className="avatar-scene">
        <div className="avatar-wrapper">
          <img src={avatarImage} alt="3D avatar" className="avatar-figure" />
          <div className={`avatar-mouth ${talking ? "is-talking" : ""}`} />
        </div>
      </div>
    </div>
  );
}
