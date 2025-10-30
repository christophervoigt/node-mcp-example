import { makeNWSRequest } from '../utils/requestHandler.js';
const NWS_API_BASE = 'https://api.weather.gov';
/**
 * Get weather alerts for a state
 */
export const getAlertsHandler = async ({ state }) => {
    const stateCode = state.toUpperCase();
    const alertsUrl = `${NWS_API_BASE}/alerts?area=${stateCode}`;
    const alertsData = await makeNWSRequest(alertsUrl);
    if (!alertsData) {
        return {
            content: [
                {
                    type: 'text',
                    text: 'Failed to retrieve alerts data',
                },
            ],
        };
    }
    const features = alertsData.features || [];
    if (features.length === 0) {
        return {
            content: [
                {
                    type: 'text',
                    text: `No active alerts for ${stateCode}`,
                },
            ],
        };
    }
    const formattedAlerts = features.map((feature) => {
        const props = feature.properties;
        return [
            `Event: ${props.event || 'Unknown'}`,
            `Area: ${props.areaDesc || 'Unknown'}`,
            `Severity: ${props.severity || 'Unknown'}`,
            `Status: ${props.status || 'Unknown'}`,
            `Headline: ${props.headline || 'No headline'}`,
            '---',
        ].join('\n');
    });
    const alertsText = `Active alerts for ${stateCode}:\n\n${formattedAlerts.join('\n')}`;
    return {
        content: [
            {
                type: 'text',
                text: alertsText,
            },
        ],
    };
};
/**
 * Get weather forecast for a location
 */
export const getForecastHandler = async ({ latitude, longitude }) => {
    // Get grid point data
    const pointsUrl = `${NWS_API_BASE}/points/${latitude.toFixed(4)},${longitude.toFixed(4)}`;
    const pointsData = await makeNWSRequest(pointsUrl);
    if (!pointsData) {
        return {
            content: [
                {
                    type: 'text',
                    text: `Failed to retrieve grid point data for coordinates: ${latitude}, ${longitude}. This location may not be supported by the NWS API (only US locations are supported).`,
                },
            ],
        };
    }
    const forecastUrl = pointsData.properties?.forecast;
    if (!forecastUrl) {
        return {
            content: [
                {
                    type: 'text',
                    text: 'Failed to get forecast URL from grid point data',
                },
            ],
        };
    }
    // Get forecast data
    const forecastData = await makeNWSRequest(forecastUrl);
    if (!forecastData) {
        return {
            content: [
                {
                    type: 'text',
                    text: 'Failed to retrieve forecast data',
                },
            ],
        };
    }
    const periods = forecastData.properties?.periods || [];
    if (periods.length === 0) {
        return {
            content: [
                {
                    type: 'text',
                    text: 'No forecast periods available',
                },
            ],
        };
    }
    // Format forecast periods
    const formattedForecast = periods.map((period) => [
        `${period.name || 'Unknown'}:`,
        `Temperature: ${period.temperature || 'Unknown'}°${period.temperatureUnit || 'F'}`,
        `Wind: ${period.windSpeed || 'Unknown'} ${period.windDirection || ''}`,
        `${period.shortForecast || 'No forecast available'}`,
        '---',
    ].join('\n'));
    const forecastText = `Forecast for ${latitude}, ${longitude}:\n\n${formattedForecast.join('\n')}`;
    return {
        content: [
            {
                type: 'text',
                text: forecastText,
            },
        ],
    };
};
