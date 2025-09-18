// Real location data for Erode district
// Processed from erode_soil_dataset.csv and Station Ground Water Level Information (1).csv

const soilData = {
  "Erode": { sandy: 30, loamy: 40, clayey: 20, rocky: 10 },
  "Perundurai": { sandy: 35, loamy: 35, clayey: 15, rocky: 15 },
  "Bhavani": { sandy: 25, loamy: 30, clayey: 25, rocky: 20 },
  "Gobichettipalayam": { sandy: 20, loamy: 35, clayey: 30, rocky: 15 },
  "Sathyamangalam": { sandy: 15, loamy: 30, clayey: 35, rocky: 20 },
  "Anthiyur": { sandy: 25, loamy: 40, clayey: 20, rocky: 15 },
  "Nambiyur": { sandy: 30, loamy: 35, clayey: 20, rocky: 15 },
  "Kodumudi": { sandy: 40, loamy: 30, clayey: 15, rocky: 15 },
  "Chennimalai": { sandy: 35, loamy: 35, clayey: 20, rocky: 10 },
  "Modakurichi": { sandy: 30, loamy: 40, clayey: 20, rocky: 10 },
  "Ammapettai": { sandy: 20, loamy: 35, clayey: 30, rocky: 15 },
  "Kanjikoil": { sandy: 30, loamy: 30, clayey: 20, rocky: 20 },
  "Kolappalur": { sandy: 25, loamy: 35, clayey: 20, rocky: 20 },
  "Surampatti": { sandy: 35, loamy: 30, clayey: 15, rocky: 20 },
  "Kasipalayam": { sandy: 40, loamy: 30, clayey: 15, rocky: 15 },
  "Solar": { sandy: 30, loamy: 35, clayey: 20, rocky: 15 },
  "Nasiyanur": { sandy: 25, loamy: 40, clayey: 20, rocky: 15 },
  "Avalpoondurai": { sandy: 35, loamy: 30, clayey: 15, rocky: 20 },
  "Vellode": { sandy: 30, loamy: 35, clayey: 20, rocky: 15 },
  "Unjalur": { sandy: 40, loamy: 30, clayey: 15, rocky: 15 },
  "Ellapalayam": { sandy: 30, loamy: 35, clayey: 20, rocky: 15 },
  "Pallipalayam": { sandy: 25, loamy: 40, clayey: 20, rocky: 15 },
  "Lakshmi Nagar": { sandy: 35, loamy: 30, clayey: 15, rocky: 20 },
  "Veerappanchatram": { sandy: 30, loamy: 35, clayey: 20, rocky: 15 }
};

const groundwaterData = {
  "Alangiyam": { min: 8.42, max: 8.43, average: 8.425 },
  "Alukuli": { min: 11.01, max: 11.07, average: 11.04 },
  "Ammapet": { min: 9.66, max: 9.67, average: 9.665 },
  "Arachchalur": { min: 7.49, max: 7.49, average: 7.49 },
  "Ariyappanpalayam": { min: 5.9, max: 5.9, average: 5.9 },
  "Asanur": { min: 12.12, max: 17.71, average: 14.915 },
  "Basuvapatti": { min: 7.72, max: 7.74, average: 7.73 },
  "Chengapalli": { min: 6.08, max: 6.09, average: 6.085 },
  "Chennampatti": { min: 1, max: 1, average: 1 },
  "Chennimalai": { min: 2.34, max: 2.35, average: 2.345 },
  "Dharapuram": { min: 3.66, max: 3.67, average: 3.665 },
  "E.Vellampalayam": { min: 5.41, max: 5.41, average: 5.41 },
  "Erode": { min: 5.53, max: 5.67, average: 5.6 },
  "Gobichettipalayam": { min: 9.85, max: 9.89, average: 9.87 },
  "Guruvareddiyur": { min: 18.08, max: 18.11, average: 18.095 },
  "Kambaliyampatti": { min: 7.26, max: 7.29, average: 7.275 },
  "Kambanaickenpalayam": { min: 16.99, max: 17, average: 16.995 },
  "Kangayam": { min: 9.01, max: 9.03, average: 9.02 },
  "Karumancheri": { min: 9.79, max: 9.8, average: 9.795 },
  "Kathampalayam": { min: 5.77, max: 5.98, average: 5.875 },
  "Kattupalayam": { min: 6.08, max: 6.09, average: 6.085 },
  "Kavilipalayam": { min: 5.08, max: 5.09, average: 5.085 },
  "Kodumudi": { min: 5.76, max: 5.98, average: 5.87 },
  "Kottamangalam": { min: 19.24, max: 22.66, average: 20.95 },
  "Kugalur": { min: 8.52, max: 8.61, average: 8.565 },
  "Kunnathur": { min: 11.31, max: 11.31, average: 11.31 },
  "Kurichi": { min: 7.26, max: 8.3, average: 7.78 },
  "Malaiyapalayam": { min: 8.1, max: 8.12, average: 8.11 },
  "Mulanur": { min: 8.97, max: 9.2, average: 9.085 },
  "Muttur": { min: 8.31, max: 8.32, average: 8.315 },
  "Nagalapuram": { min: 4.11, max: 4.21, average: 4.16 },
  "Nallampatti": { min: 10.07, max: 10.08, average: 10.075 },
  "Nilangelvalasu": { min: 7.57, max: 7.57, average: 7.57 },
  "Olapalayam": { min: 7.88, max: 7.94, average: 7.91 },
  "Padiyur": { min: 10.51, max: 10.52, average: 10.515 },
  "Pandiyampalayam": { min: 7.05, max: 7.06, average: 7.055 },
  "Periyapuliyur": { min: 0.37, max: 0.71, average: 0.54 },
  "Priyakolanalli": { min: 3.54, max: 3.7, average: 3.62 },
  "Puduppai": { min: 5.96, max: 5.97, average: 5.965 },
  "Pungaipuliampatti": { min: 10.71, max: 10.76, average: 10.735 },
  "Sangarandampalayam": { min: 20.61, max: 20.76, average: 20.685 },
  "Settunampalayam": { min: 29.84, max: 29.85, average: 29.845 },
  "Urachikottai": { min: 217.46, max: 217.46, average: 217.46 },
  "Uthukuli": { min: 17.8, max: 17.8, average: 17.8 },
  "Velliyampalayamputhur": { min: 9.76, max: 9.79, average: 9.775 }
};

// Location mapping - maps user input locations to our datasets
const locationMapping = {
  // Direct matches
  "Erode": { soil: "Erode", groundwater: "Erode" },
  "Perundurai": { soil: "Perundurai", groundwater: "Perundurai" },
  "Bhavani": { soil: "Bhavani", groundwater: "Bhavani" },
  "Gobichettipalayam": { soil: "Gobichettipalayam", groundwater: "Gobichettipalayam" },
  "Sathyamangalam": { soil: "Sathyamangalam", groundwater: "Sathyamangalam" },
  "Anthiyur": { soil: "Anthiyur", groundwater: "Anthiyur" },
  "Nambiyur": { soil: "Nambiyur", groundwater: "Nambiyur" },
  "Kodumudi": { soil: "Kodumudi", groundwater: "Kodumudi" },
  "Chennimalai": { soil: "Chennimalai", groundwater: "Chennimalai" },
  "Modakurichi": { soil: "Modakurichi", groundwater: "Modakurichi" },
  "Ammapettai": { soil: "Ammapettai", groundwater: "Ammapet" },
  "Kanjikoil": { soil: "Kanjikoil", groundwater: "Kanjikoil" },
  "Kolappalur": { soil: "Kolappalur", groundwater: "Kolappalur" },
  "Surampatti": { soil: "Surampatti", groundwater: "Surampatti" },
  "Kasipalayam": { soil: "Kasipalayam", groundwater: "Kasipalayam" },
  "Solar": { soil: "Solar", groundwater: "Solar" },
  "Nasiyanur": { soil: "Nasiyanur", groundwater: "Nasiyanur" },
  "Avalpoondurai": { soil: "Avalpoondurai", groundwater: "Avalpoondurai" },
  "Vellode": { soil: "Vellode", groundwater: "Vellode" },
  "Unjalur": { soil: "Unjalur", groundwater: "Unjalur" },
  "Ellapalayam": { soil: "Ellapalayam", groundwater: "Ellapalayam" },
  "Pallipalayam": { soil: "Pallipalayam", groundwater: "Pallipalayam" },
  "Lakshmi Nagar": { soil: "Lakshmi Nagar", groundwater: "Lakshmi Nagar" },
  "Veerappanchatram": { soil: "Veerappanchatram", groundwater: "Veerappanchatram" },
  
  // Regional groupings for areas not directly in datasets
  "Erode District": { soil: "Erode", groundwater: "Erode" },
  "Erode City": { soil: "Erode", groundwater: "Erode" },
  "Erode Town": { soil: "Erode", groundwater: "Erode" },
  "Perundurai Town": { soil: "Perundurai", groundwater: "Perundurai" },
  "Bhavani Town": { soil: "Bhavani", groundwater: "Bhavani" },
  "Gobi": { soil: "Gobichettipalayam", groundwater: "Gobichettipalayam" },
  "Gobichettipalayam Town": { soil: "Gobichettipalayam", groundwater: "Gobichettipalayam" },
  "Sathyamangalam Town": { soil: "Sathyamangalam", groundwater: "Sathyamangalam" },
  "Anthiyur Town": { soil: "Anthiyur", groundwater: "Anthiyur" },
  "Nambiyur Town": { soil: "Nambiyur", groundwater: "Nambiyur" },
  "Kodumudi Town": { soil: "Kodumudi", groundwater: "Kodumudi" },
  "Chennimalai Town": { soil: "Chennimalai", groundwater: "Chennimalai" },
  "Modakurichi Town": { soil: "Modakurichi", groundwater: "Modakurichi" },
  "Ammapettai Town": { soil: "Ammapettai", groundwater: "Ammapet" },
  "Kanjikoil Town": { soil: "Kanjikoil", groundwater: "Kanjikoil" },
  "Kolappalur Town": { soil: "Kolappalur", groundwater: "Kolappalur" },
  "Surampatti Town": { soil: "Surampatti", groundwater: "Surampatti" },
  "Kasipalayam Town": { soil: "Kasipalayam", groundwater: "Kasipalayam" },
  "Solar Town": { soil: "Solar", groundwater: "Solar" },
  "Nasiyanur Town": { soil: "Nasiyanur", groundwater: "Nasiyanur" },
  "Avalpoondurai Town": { soil: "Avalpoondurai", groundwater: "Avalpoondurai" },
  "Vellode Town": { soil: "Vellode", groundwater: "Vellode" },
  "Unjalur Town": { soil: "Unjalur", groundwater: "Unjalur" },
  "Ellapalayam Town": { soil: "Ellapalayam", groundwater: "Ellapalayam" },
  "Pallipalayam Town": { soil: "Pallipalayam", groundwater: "Pallipalayam" },
  "Lakshmi Nagar Town": { soil: "Lakshmi Nagar", groundwater: "Lakshmi Nagar" },
  "Veerappanchatram Town": { soil: "Veerappanchatram", groundwater: "Veerappanchatram" }
};

// Function to get location data
function getLocationData(locationName) {
  const normalizedLocation = locationName.trim();
  const mapping = locationMapping[normalizedLocation];
  
  if (!mapping) {
    // Default to Erode if location not found
    console.warn(`Location "${normalizedLocation}" not found in dataset, using Erode as default`);
    return {
      soil: soilData["Erode"],
      groundwater: groundwaterData["Erode"],
      locationName: "Erode",
      isDefault: true
    };
  }
  
  const soilInfo = soilData[mapping.soil];
  const groundwaterInfo = groundwaterData[mapping.groundwater];
  
  if (!soilInfo || !groundwaterInfo) {
    console.warn(`Data missing for location "${normalizedLocation}", using Erode as default`);
    return {
      soil: soilData["Erode"],
      groundwater: groundwaterData["Erode"],
      locationName: "Erode",
      isDefault: true
    };
  }
  
  // Determine dominant soil type
  const soilTypes = Object.entries(soilInfo);
  const dominantSoil = soilTypes.reduce((max, current) => 
    current[1] > max[1] ? current : max
  );
  
  return {
    soil: soilInfo,
    groundwater: groundwaterInfo,
    dominantSoilType: dominantSoil[0],
    locationName: mapping.soil,
    isDefault: false
  };
}

// Function to get all available locations
function getAvailableLocations() {
  return Object.keys(locationMapping).sort();
}

// Function to get soil composition for a location
function getSoilComposition(locationName) {
  const locationData = getLocationData(locationName);
  return locationData.soil;
}

// Function to get groundwater depth for a location
function getGroundwaterDepth(locationName) {
  const locationData = getLocationData(locationName);
  return locationData.groundwater.average;
}

// Function to get dominant soil type
function getDominantSoilType(locationName) {
  const locationData = getLocationData(locationName);
  return locationData.dominantSoilType;
}

module.exports = {
  soilData,
  groundwaterData,
  locationMapping,
  getLocationData,
  getAvailableLocations,
  getSoilComposition,
  getGroundwaterDepth,
  getDominantSoilType
};
