// --- Axis and Colors ---
const size = 600;
const axisMin = -10, axisMax = 10;
const axisRange = axisMax - axisMin;
const colors = [
    '#e6194b', '#3cb44b', '#ffe119', '#4363d8', '#f58231', '#911eb4'
];

function toCanvas(x, y) {
    // Map (-10,10) to canvas coordinates
    return [
        ((x - axisMin) / axisRange) * size,
        size - ((y - axisMin) / axisRange) * size
    ];
}

function drawClusters(points, centroids, assignments) {
    ctx.clearRect(0, 0, size, size);
    // Draw axes
    ctx.strokeStyle = '#888';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, size/2);
    ctx.lineTo(size, size/2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(size/2, 0);
    ctx.lineTo(size/2, size);
    ctx.stroke();
    // Draw points
    for (let i = 0; i < points.length; i++) {
        const pt = points[i];
        const [cx, cy] = toCanvas(pt[0], pt[1]);
        ctx.beginPath();
        ctx.arc(cx, cy, 6, 0, 2*Math.PI);
        ctx.fillStyle = assignments ? colors[assignments[i]] : '#0074D9';
        ctx.fill();
        ctx.strokeStyle = '#333';
        ctx.stroke();
    }
    // Draw centroids
    if (centroids) {
        for (let i = 0; i < centroids.length; i++) {
            const c = centroids[i];
            const [cx, cy] = toCanvas(c[0], c[1]);
            ctx.beginPath();
            ctx.arc(cx, cy, 12, 0, 2*Math.PI);
            ctx.fillStyle = colors[i];
            ctx.fill();
            ctx.strokeStyle = '#333';
            ctx.lineWidth = 3;
            ctx.stroke();
            ctx.lineWidth = 1;
        }
    }
}

function randomClusterCenters(k) {
    // Spread out cluster centers
    let centers = [];
    for (let i = 0; i < k; i++) {
        let angle = (2 * Math.PI * i) / k;
        let r = 6; // radius from center
        let x = r * Math.cos(angle);
        let y = r * Math.sin(angle);
        centers.push([x + (Math.random()-0.5), y + (Math.random()-0.5)]);
    }
    return centers;
}

function generateClusters(k, pointsPerCluster = 20) {
    let centers = randomClusterCenters(k);
    let pts = [];
    for (let i = 0; i < k; i++) {
        for (let j = 0; j < pointsPerCluster; j++) {
            let angle = Math.random() * 2 * Math.PI;
            let radius = Math.random() * 1.5 + 0.5;
            let x = centers[i][0] + Math.cos(angle) * radius + (Math.random()-0.5)*0.5;
            let y = centers[i][1] + Math.sin(angle) * radius + (Math.random()-0.5)*0.5;
            pts.push([x, y]);
        }
    }
    return pts;
}
// --- Main Graph Setup ---
const canvas = document.getElementById('mainGraph');
const ctx = canvas.getContext('2d');


function randomCentroids(k) {
    // Place centroids randomly
    let cents = [];
    for (let i = 0; i < k; i++) {
        cents.push([
            Math.random() * axisRange + axisMin,
            Math.random() * axisRange + axisMin
        ]);
    }
    return cents;
}

function assignClusters(points, centroids) {
    // Assign each point to nearest centroid
    let assignments = [];
    for (const pt of points) {
        let minDist = Infinity, idx = 0;
        for (let i = 0; i < centroids.length; i++) {
            let c = centroids[i];
            let dist = (pt[0]-c[0])**2 + (pt[1]-c[1])**2;
            if (dist < minDist) {
                minDist = dist;
                idx = i;
            }
        }
        assignments.push(idx);
    }
    return assignments;
}

function moveCentroids(points, assignments, k) {
    // Move centroids to mean of assigned points
    let cents = Array.from({length: k}, () => [0,0]);
    let counts = Array.from({length: k}, () => 0);
    for (let i = 0; i < points.length; i++) {
        let idx = assignments[i];
        cents[idx][0] += points[i][0];
        cents[idx][1] += points[i][1];
        counts[idx]++;
    }
    for (let i = 0; i < k; i++) {
        if (counts[i] > 0) {
            cents[i][0] /= counts[i];
            cents[i][1] /= counts[i];
        } else {
            // If no points assigned, keep centroid in place
            cents[i] = cents[i];
        }
    }
    return cents;
}

function computeKMeansInertia(points, centroids, assignments) {
    let inertia = 0;
    for (let i = 0; i < points.length; i++) {
        let c = centroids[assignments[i]];
        let dist = (points[i][0]-c[0])**2 + (points[i][1]-c[1])**2;
        inertia += dist;
    }
    return inertia / points.length;
}

// --- Elbow Method Graph ---
const elbowCanvas = document.getElementById('elbowGraph');
const elbowCtx = elbowCanvas.getContext('2d');
const elbowSize = 300;

let elbowHistory = [];

function drawElbowHistory() {
    elbowCtx.clearRect(0, 0, elbowSize, elbowSize);
    // Axes
    elbowCtx.strokeStyle = '#888';
    elbowCtx.beginPath();
    elbowCtx.moveTo(40, elbowSize-40);
    elbowCtx.lineTo(elbowSize-20, elbowSize-40);
    elbowCtx.moveTo(40, elbowSize-40);
    elbowCtx.lineTo(40, 30);
    elbowCtx.stroke();
    // Labels
    elbowCtx.font = '14px Arial';
    elbowCtx.fillStyle = '#333';
    elbowCtx.fillText('Step', elbowSize-60, elbowSize-45);
    elbowCtx.fillText('Inertia', 5, 35);
    // Plot inertia history
    if (elbowHistory.length === 0) return;
    let maxInertia = Math.max(...elbowHistory, 1);
    for (let i = 0; i < elbowHistory.length; i++) {
        let x = 40 + (i)*(elbowSize-80)/(Math.max(elbowHistory.length-1,1));
        let y = elbowSize-40 - (elbowHistory[i]/maxInertia)*(elbowSize-80);
        // Point
        elbowCtx.beginPath();
        elbowCtx.arc(x, y, 6, 0, 2*Math.PI);
        elbowCtx.fillStyle = '#0074D9';
        elbowCtx.fill();
        // Line
        if (i > 0) {
            let prevX = 40 + (i-1)*(elbowSize-80)/(Math.max(elbowHistory.length-1,1));
            let prevY = elbowSize-40 - (elbowHistory[i-1]/maxInertia)*(elbowSize-80);
            elbowCtx.beginPath();
            elbowCtx.moveTo(prevX, prevY);
            elbowCtx.lineTo(x, y);
            elbowCtx.strokeStyle = '#0074D9';
            elbowCtx.stroke();
        }
    }
}

// --- Main Logic ---
let points = [];
let centroids = [];
let assignments = [];
const k = 6;
let elbowCentroidsHistory = [];
let elbowAssignmentsHistory = [];

function updateAll() {
    drawClusters(points, centroids, assignments);
    drawElbowHistory();
}

function runKMeansFull() {
    elbowHistory = [];
    elbowCentroidsHistory = [];
    elbowAssignmentsHistory = [];
    centroids = randomCentroids(k);
    let currCentroids = centroids.map(c => [...c]);
    let currAssignments = assignClusters(points, currCentroids);
    for (let step = 0; step < 10; step++) {
        currAssignments = assignClusters(points, currCentroids);
        currCentroids = moveCentroids(points, currAssignments, k);
        elbowCentroidsHistory.push(currCentroids.map(c => [...c]));
        elbowAssignmentsHistory.push([...currAssignments]);
        elbowHistory.push(computeKMeansInertia(points, currCentroids, currAssignments));
    }
    // Set to final step
    centroids = elbowCentroidsHistory[elbowCentroidsHistory.length-1].map(c => [...c]);
    assignments = [...elbowAssignmentsHistory[elbowAssignmentsHistory.length-1]];
}

elbowCanvas.addEventListener('click', function(e) {
    if (elbowHistory.length === 0) return;
    const rect = elbowCanvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    let maxInertia = Math.max(...elbowHistory, 1);
    for (let i = 0; i < elbowHistory.length; i++) {
        let px = 40 + (i)*(elbowSize-80)/(Math.max(elbowHistory.length-1,1));
        let py = elbowSize-40 - (elbowHistory[i]/maxInertia)*(elbowSize-80);
        if ((x-px)**2 + (y-py)**2 < 36) { // within 6px
            centroids = elbowCentroidsHistory[i].map(c => [...c]);
            assignments = [...elbowAssignmentsHistory[i]];
            updateAll();
            break;
        }
    }
});

// Initial draw: generate clusters and run K-means
points = generateClusters(k, 20);
runKMeansFull();
updateAll();
