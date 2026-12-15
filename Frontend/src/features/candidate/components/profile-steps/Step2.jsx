
  import { useRef, useState } from "react";
  import TextInput from "../../../../shared/components/forms/TextInput";
  import PrimaryBtn from "../../../../shared/components/ui/PrimaryBtn";
  import Field from "../../../../shared/components/forms/Field";
  import SelectInput from "../../../../shared/components/forms/SelectInput";
  import TextareaInput from "../../../../shared/components/forms/TextareaInput";
  import { CITIES, COUNTRIES,COUNTRY_DIAL_CODES } from "../../constant";
  import { uploadCandidatePhoto } from "../../services/candidateService";


  function Step2({ data, setData }) {
    const [photoUploading, setPhotoUploading] = useState(false);
    const fileRef = useRef();
const upd = (k, v) => setData(d => ({ ...d, [k]: v }));

const selectedCountry = data.country || "Pakistan";

const dialCode = COUNTRY_DIAL_CODES[selectedCountry] || "+92";

const cities = CITIES[selectedCountry] || [];

const bioWords = (data.bio || '').trim().split(/\s+/).filter(Boolean).length;

const getLocalPhone = (phone, code) => {
  if (!phone) return "";

  const value = String(phone).trim();

  if (value.startsWith(code)) {
    return value.slice(code.length).trim();
  }

  if (value.startsWith("+")) {
    return value.replace(/^\+\d{1,4}\s*/, "");
  }

  return value;
};

const handleCountryChange = (country) => {
  const oldCode =
    COUNTRY_DIAL_CODES[data.country || "Pakistan"] || "+92";

  const newCode = COUNTRY_DIAL_CODES[country] || "+92";

  const localNumber = getLocalPhone(data.phone, oldCode);

  upd("country", country);
  upd("city", "");

  upd(
    "phone",
    localNumber ? `${newCode} ${localNumber}` : ""
  );
};

  const handlePhoto = async (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      alert("Please select a JPG, PNG or WEBP image.");
      e.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      alert("Profile photo must be 2 MB or smaller.");
      e.target.value = "";
      return;
    }

 
try {
  setPhotoUploading(true);

  const result = await uploadCandidatePhoto(file);

  const API_BASE_URL = (
    import.meta.env.VITE_API_URL || "http://localhost:5000/api"
  ).replace(/\/api\/?$/, "");

  console.log("Upload response:", result);
  console.log("Image URL:", `${API_BASE_URL}${result.photoUrl}`);

  upd("photo", result.photo);
  upd("photoPreview", `${API_BASE_URL}${result.photoUrl}`);

} catch (error) {
  alert(error.message);
} finally {
  setPhotoUploading(false);
  e.target.value = "";
}
  };

    return (
      <div style={{ animation:'fadeUp .4s ease both' }}>
        <div style={{ marginBottom:28 }}>
          <div style={{ fontFamily:'Bebas Neue', fontSize:11, letterSpacing:5, color:'#3ddc84', marginBottom:8 }}>STEP 2 OF 5</div>
          <h2 style={{ fontFamily:'Bebas Neue', fontSize:32, letterSpacing:3, lineHeight:1, marginBottom:6 }}>PERSONAL INFO</h2>
          <p style={{ fontSize:13, color:'#555' }}>Fill in your details so recruiters can reach you.</p>
        </div>

        {/* Photo */}
        <div style={{ background:'#111', border:'1px solid #1e1e1e', borderRadius:12, padding:20, marginBottom:22, display:'flex', alignItems:'center', gap:20 }}>
          <div
            onClick={() => fileRef.current.click()}
            style={{
              width:80, height:80, borderRadius:'50%', background:'#1a1a1a',
              border: `2px solid ${
    data.photoPreview ? "#3ddc84" : "#2a2a2a"
  }`,
              cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center',
              overflow:'hidden', flexShrink:0, transition:'border-color .2s',
            }}>
          {data.photoPreview ? (
    <img
      src={data.photoPreview}
      alt="Candidate profile"
      style={{
        width: "100%",
        height: "100%",
        objectFit: "cover",
      }}
    />
  ) : (
    <span style={{ fontSize: 26, color: "#333" }}>+</span>
  )}
          </div>
          <input ref={fileRef} type="file" accept="image/*" onChange={handlePhoto} style={{ display:'none' }}/>
          <div>
            <div style={{ fontSize:14, fontWeight:700, color:'#ccc', marginBottom:4 }}>Profile Photo</div>
            <div style={{ fontSize:11, color:'#444', marginBottom:10 }}>JPG or PNG · Recommended 400×400px</div>
          <PrimaryBtn
    size="sm"
    variant="ghost"
    onClick={() => fileRef.current.click()}
    disabled={photoUploading}
  >
    {photoUploading
      ? "Uploading..."
      : data.photo
        ? "↺ Change Photo"
        : "+ Upload Photo"}
  </PrimaryBtn>
          </div>
        </div>

        {/* Name row */}
        <div className="form-grid-2" style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14, marginBottom:14 }}>
          <Field label="First Name"><TextInput value={data.firstName||''} onChange={v=>upd('firstName',v)} placeholder="Alex"/></Field>
          <Field label="Last Name"><TextInput value={data.lastName||''} onChange={v=>upd('lastName',v)} placeholder="Morgan"/></Field>
        </div>

        <div className="form-grid-2" style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14, marginBottom:14 }}>
          <Field label="Email Address"><TextInput value={data.email||''} onChange={v=>upd('email',v)} placeholder="alex@example.com" type="email"/></Field>
<Field label="Phone Number">
  <div style={{
    display: "flex",
    alignItems: "center",
    gap: 10,
  }}>
    <div style={{
      minWidth: 65,
      height: 42,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: "#151515",
      border: "1px solid #292929",
      borderRadius: 8,
      color: "#3ddc84",
      fontSize: 14,
      fontWeight: 600,
      padding: "0 10px",
    }}>
      {dialCode}
    </div>

    <div style={{ flex: 1, minWidth: 0 }}>
      <TextInput
        value={getLocalPhone(data.phone, dialCode)}
        onChange={v => {
          const localNumber = v.replace(/[^\d]/g, "");

          upd(
            "phone",
            localNumber ? `${dialCode} ${localNumber}` : ""
          );
        }}
        placeholder="300 0000000"
      />
    </div>
  </div>
</Field>        </div>

        <div className="form-grid-2" style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14, marginBottom:14 }}>
          <Field label="Country">
    <SelectInput
      value={selectedCountry}
      onChange={handleCountryChange}
      options={COUNTRIES}
      placeholder="Select country"
    />
  </Field>
          <Field label="City">
            <SelectInput value={data.city||''} onChange={v=>upd('city',v)} options={cities} placeholder="Select city"/>
          </Field>
        </div>

        <div className="form-grid-2" style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14, marginBottom:14 }}>
        <Field label="LinkedIn URL">
    <TextInput
      value={data.linkedin || ""}
      onChange={v => upd("linkedin", v)}
      placeholder="https://linkedin.com/in/yourname"
    />
  </Field>

  <Field label="Portfolio URL">
    <TextInput
      value={data.portfolio || ""}
      onChange={v => upd("portfolio", v)}
      placeholder="https://yourportfolio.com"
    />
  </Field> </div>

        <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
          <Field label="Professional Headline" hint="Keep it under 80 characters">
            <TextInput value={data.headline||''} onChange={v=>upd('headline',v)} placeholder="Senior Full-Stack Engineer · 6 yrs exp · Open to Remote"/>
          </Field>

          <Field label="Bio" hint={`${bioWords} / 150 words`}>
            <TextareaInput value={data.bio||''} onChange={v=>upd('bio',v)} rows={5}
              placeholder="Tell recruiters what makes you unique — your expertise, approach, and what you're looking for next."/>
          </Field>

          <div className="form-grid-3" style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:14 }}>
      <Field label="Availability">
    <SelectInput
      value={data.availability || ""}
      onChange={v => upd("availability", v)}
      options={[
        "Immediately",
        "Within 2 weeks",
        "Within a month",
        "Not looking",
      ]}
      placeholder="Availability"
    />
  </Field>
  <Field label="Work Preference">
    <SelectInput
      value={data.workPref || ""}
      onChange={v => upd("workPref", v)}
      options={[
        "Remote",
        "On-site",
        "Hybrid",
        "Any",
      ]}
      placeholder="Preference"
    />
  </Field>
            <Field label="Years of Experience">
              <SelectInput value={data.yearsExp||''} onChange={v=>upd('yearsExp',v)}
                options={['Less than 1 year','1–3 years','3–5 years','5–8 years','8–12 years','12+ years']}
                placeholder="Experience"/>
            </Field>
          </div>

          <Field label="Expected Annual Salary">
            <div className="form-grid-2" style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
              <TextInput value={data.salaryMin||''} onChange={v=>upd('salaryMin',v)} placeholder="Min · $60,000 / year"/>
              <TextInput value={data.salaryMax||''} onChange={v=>upd('salaryMax',v)} placeholder="Max · $90,000 / year"/>
            </div>
          </Field>
        </div>
      </div>
    );
  }


  export default Step2